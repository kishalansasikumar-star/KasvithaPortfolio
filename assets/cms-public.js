(function () {
  'use strict';
  const config = window.KASVITHA_CONFIG;
  const categories = ['oil', 'portrait', 'landscape', 'traditional', 'modern', 'watercolour', 'sketch'];
  function getCategories(content) {
    const list = categories.map(id => ({ id, label: { oil: 'Oil Painting', watercolour: 'Watercolour' }[id] || id[0].toUpperCase() + id.slice(1) }));
    for (const category of content?.settings?.artworkCategories || []) {
      if (!list.some(item => item.id === category.id)) list.push(category);
    }
    return list;
  }
  function getArtworkImages(artwork) {
    if (Array.isArray(artwork.images) && artwork.images.length) return artwork.images;
    return artwork.src ? [{ src: artwork.src, originalSrc: artwork.originalSrc, originalName: artwork.originalName, originalBytes: artwork.originalBytes, h: artwork.h }] : [];
  }
  function safeURL(value, image) {
    if (typeof value !== 'string' || !value.trim() || /[\u0000-\u0020\\]/.test(value)) return false;
    if (value.startsWith('//')) return false;
    try {
      const url = new URL(value, location.origin);
      return ['http:', 'https:'].includes(url.protocol) || (!image && ['mailto:', 'tel:'].includes(url.protocol));
    } catch (_) { return false; }
  }
  async function jsonFetch(url, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error('Content request failed (' + response.status + ')');
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  function bind(root, values) {
    for (const kind of ['text', 'href', 'src', 'alt', 'data-count', 'data-suffix']) {
      const selector = '[data-cms-' + kind + ']';
      const elements = [...root.querySelectorAll(selector)];
      if (root.matches && root.matches(selector)) elements.unshift(root);
      elements.forEach(el => {
        const key = el.getAttribute('data-cms-' + kind);
        if (!Object.prototype.hasOwnProperty.call(values, key)) return;
        const value = String(values[key] ?? '');
        if (kind === 'text') { el.textContent = value; if (value.includes('\n')) el.style.whiteSpace = 'pre-line'; }
        else if (kind === 'href' || kind === 'src') {
          if (safeURL(value, kind === 'src')) {
            el.setAttribute(kind, /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value) ? value : '/' + value);
            if (kind === 'href' && !/\.pdf(?:$|\?)/i.test(value)) el.removeAttribute('download');
          }
        } else el.setAttribute(kind, value);
      });
    }
  }
  function apply(content, defaults) {
    bind(document, content.fields);
    for (const [key, definition] of Object.entries(defaults.static)) {
      const container = document.querySelector('[data-cms-collection="' + key + '"]');
      if (!container) continue;
      container.replaceChildren();
      content.collections[key].forEach(item => {
        const template = document.createElement('template');
        template.innerHTML = definition.templates[item.template] || definition.templates[0];
        bind(template.content, item.values);
        container.appendChild(template.content);
      });
    }
    const page = document.body.dataset.page;
    const isHome = !page || page === 'home';
    const artistName = document.querySelector('.brand-txt strong')?.textContent || 'Somasekaram Kasvitha';
    const pageLabels = { gallery: 'Gallery', about: 'About the Artist', education: 'Education & Experience', awards: 'Awards and Exhibitions', research: 'Art Research', contact: 'Contact' };
    document.title = isHome ? content.settings.title : pageLabels[page] + ' | ' + artistName;
    document.querySelector('#privacy-title').textContent = content.settings.privacyTitle || 'Privacy';
    document.querySelector('#privacy-copy').textContent = content.settings.privacyText || '';
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]'])
      if (isHome) document.querySelector(selector)?.setAttribute('content', content.settings.description);
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]'])
      document.querySelector(selector)?.setAttribute('content', document.title);
    // The deployed HTML owns the canonical URL. Older database settings must
    // never switch crawlers back to the retired Netlify website after rendering.
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || content.settings.canonical;
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
    document.querySelector('meta[name="twitter:url"]')?.setAttribute('content', canonical);
    // Avoid publishing stale personal details in structured data after editing the page.
    const structured = document.querySelector('script[type="application/ld+json"]');
    if (structured) {
      const person = { '@type': 'Person', '@id': 'https://kasvitha-artist.vercel.app/#artist', name: artistName,
        jobTitle: 'Artist and Painter', url: 'https://kasvitha-artist.vercel.app/', email: content.settings.email,
        image: document.querySelector('meta[property="og:image"]')?.getAttribute('content') };
      structured.textContent = JSON.stringify({ '@context': 'https://schema.org',
        '@type': page === 'about' ? 'ProfilePage' : ['gallery', 'awards', 'research'].includes(page) ? 'CollectionPage' : 'WebPage',
        name: document.title, url: canonical, description: document.querySelector('meta[name="description"]')?.getAttribute('content'), mainEntity: person });
    }
  }
  function validate(content, defaults) {
    if (!content || !content.fields || !content.settings || !content.collections) throw new Error('Invalid content document.');
    // Refresh only unchanged original copy in older publications. Custom edits,
    // artwork uploads and newly added collection entries stay as published.
    content = JSON.parse(JSON.stringify(content));
    for (const update of defaults.copyUpdates || []) {
      let parent = content;
      for (const key of update.path.slice(0, -1)) parent = parent?.[key];
      const key = update.path[update.path.length - 1];
      if (parent && parent[key] === update.from) parent[key] = update.to;
    }
    if (content.fields['nav-skills'] === undefined) content.fields['nav-skills'] = defaults.content.fields['nav-skills'];
    if (content.fields['nav-awards-exhibitions'] === undefined) content.fields['nav-awards-exhibitions'] = defaults.content.fields['nav-awards-exhibitions'];
    if (content.fields['nav-education-experience'] === undefined) content.fields['nav-education-experience'] = defaults.content.fields['nav-education-experience'];
    for (const field of defaults.schema.fields) {
      const value = content.fields[field.key];
      if (typeof value !== 'string') throw new Error('Missing field: ' + field.label);
      if (['image', 'link'].includes(field.type) && !safeURL(value, field.type === 'image')) throw new Error('Invalid URL: ' + field.label);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.settings.email)) throw new Error('Enter a valid contact email.');
    if (!safeURL(content.settings.canonical, true)) throw new Error('Enter a valid website URL.');
    if (typeof content.settings.title !== 'string' || !content.settings.title.trim() || typeof content.settings.description !== 'string') throw new Error('Add a website title and description.');
    if (content.settings.artworkCategories !== undefined) {
      const custom = content.settings.artworkCategories;
      if (!Array.isArray(custom) || custom.length > 100) throw new Error('Use a maximum of 100 custom categories.');
      const ids = new Set(categories), labels = new Set(getCategories(null).map(item => item.label.toLowerCase()));
      custom.forEach(category => {
        if (!category || typeof category.id !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(category.id) || ids.has(category.id) || typeof category.label !== 'string' || !category.label.trim() || category.label.length > 80 || labels.has(category.label.trim().toLowerCase())) throw new Error('Categories need unique names and valid IDs.');
        ids.add(category.id); labels.add(category.label.trim().toLowerCase());
      });
    }
    for (const [key, schema] of Object.entries(defaults.schema.collections)) {
      const items = content.collections[key];
      if (!Array.isArray(items)) throw new Error('Missing collection: ' + key);
      if (items.length > 1000) throw new Error('Too many items in ' + key);
      items.forEach(item => {
        const fields = schema.static ? defaults.static[key].fields[item.template] : schema.fields;
        if (!fields) throw new Error('Invalid template in ' + key);
        const values = schema.static ? item.values : item;
        for (const field of fields) {
          const value = values[field.key];
          if (value === undefined || value === null) throw new Error('Missing ' + field.label + ' in ' + schema.label);
          if (field.type === 'number' && (!Number.isFinite(Number(value)) || Number(value) < 0)) throw new Error('Invalid number in ' + schema.label);
          if (['image', 'link'].includes(field.type) && !safeURL(value, field.type === 'image')) throw new Error('Invalid media / link URL in ' + schema.label);
        }
        if (key === 'artworks' && (!getCategories(content).some(category => category.id === item.c) || !String(item.t).trim() || Number(item.h) <= 0)) throw new Error('Artwork needs a title, category and positive image height.');
        if (key === 'artworks' && item.originalSrc && !safeURL(item.originalSrc, true)) throw new Error('Invalid original image URL.');
        if (key === 'artworks' && item.images !== undefined) {
          if (!Array.isArray(item.images) || !item.images.length || item.images.length > 20) throw new Error('Each artwork needs between 1 and 20 photos.');
          item.images.forEach(photo => {
            if (!photo || !safeURL(photo.src, true) || (photo.originalSrc && !safeURL(photo.originalSrc, true)) || !Number.isFinite(Number(photo.h)) || Number(photo.h) <= 0) throw new Error('Invalid artwork photo.');
          });
          if (item.src !== item.images[0].src || (item.originalSrc || '') !== (item.images[0].originalSrc || '') || Number(item.h) !== Number(item.images[0].h)) throw new Error('Artwork cover must match its first photo.');
        }
        if (key === 'exhibitions' && !['India', 'Sri Lanka', 'Nepal'].includes(item.c)) throw new Error('Exhibition country must be India, Sri Lanka or Nepal.');
      });
    }
    return content;
  }
  window.KasvithaCMS = {
    safeURL, validate, categories, getCategories, getArtworkImages,
    async load() {
      let defaults;
      // Always release the loader, including when the network or a content file fails.
      setTimeout(() => {
        document.body.classList.remove('is-loading');
        document.getElementById('loader')?.remove();
      }, 8000);
      try {
        const results = await Promise.allSettled([
          jsonFetch('/assets/cms-defaults.json'),
          jsonFetch(config.url + '/rest/v1/portfolio_content?id=eq.main&select=content', { headers: { apikey: config.key } })
        ]);
        if (results[0].status !== 'fulfilled') throw results[0].reason;
        defaults = results[0].value;
        let content = defaults.content;
        if (results[1].status === 'fulfilled' && results[1].value[0]) {
          try { content = validate(results[1].value[0].content, defaults); }
          catch (error) { console.warn('Published content is invalid; using bundled content.', error); }
        }
        apply(content, defaults);
        return content;
      } catch (error) {
        console.warn('Using original portfolio content.', error);
        return null;
      }
    }
  };
})();
