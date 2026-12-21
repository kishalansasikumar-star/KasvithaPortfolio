(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const config = window.KASVITHA_CONFIG;
  const cms = window.KasvithaCMS;
  const clone = value => JSON.parse(JSON.stringify(value));
  let client, defaults, content, version = null, dirty = false, active = 'overview', uploadCount = 0, publishing = false, user = null, editing = null;
  let noticeTimer;
  const titles = { overview: 'Overview', artworks: 'Artworks', home: 'Home & highlights', about: 'About', education: 'Education', skills: 'Skills', awards: 'Awards', exhibitions: 'Exhibitions', research: 'Research', experience: 'Experience', contact: 'Contact', branding: 'Branding & CV', navigation: 'Navigation', footer: 'Footer', settings: 'SEO & settings', media: 'Media library', account: 'Account' };
  const icons = ['dashboard', 'image', 'home', 'user', 'education', 'sparkles', 'award', 'gallery', 'book', 'briefcase', 'mail', 'palette', 'navigation', 'layout', 'settings', 'images', 'shield'];
  const iconPaths = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="4" rx="1.5"/><rect x="14" y="11" width="7" height="10" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21m6-6-3-3-5 5"/>',
    images: '<rect x="7" y="7" width="14" height="14" rx="2.5"/><path d="M17 3H6a3 3 0 0 0-3 3v11m4 0 4-4 3 3 3-3 4 4"/><circle cx="12" cy="11" r="1"/>',
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-9h6v9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
    education: '<path d="m2 9 10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6m4-2v7"/>',
    sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4m-2-2h4"/>',
    award: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12-2 9 5.5-3 5.5 3-2-9"/>',
    gallery: '<path d="M4 5h16M6 2v3m12-3v3M4 5v15h16V5M8 9h8v7H8zm-3 4H2m20 0h-3"/>',
    book: '<path d="M12 5v16m0-16C9 2 5 2 2 3v16c4-1 7-1 10 2 3-3 6-3 10-2V3c-3-1-7-1-10 2"/>',
    briefcase: '<rect x="3" y="7" width="18" height="14" rx="2.5"/><path d="M8 7V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 12c6 4 12 4 18 0m-9 1v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3 7 9 6 9-6"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 1.8-4.2 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3A8.8 8.8 0 0 0 12 3Z"/><circle cx="7.5" cy="10" r=".7"/><circle cx="10" cy="6.5" r=".7"/><circle cx="15" cy="7" r=".7"/>',
    navigation: '<path d="m3 10 18-7-7 18-3-8z"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15h18M8 15v6"/>',
    settings: '<path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3z"/><circle cx="12" cy="12" r="3"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    external: '<path d="M14 3h7v7m0-7L10 14M10 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-4"/>',
    upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    publish: '<path d="m21 3-6 18-4-8-8-4zM11 13 21 3"/>',
    edit: '<path d="m15 5 4 4M4 20l4-1L21 6a2.8 2.8 0 0 0-4-4L4 15z"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    up: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
    down: '<path d="M12 4v16m-6-6 6 6 6-6"/>',
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    logout: '<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4m6-14 5 5-5 5M9 12h11"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    cover: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
  };
  function icon(name) { return '<svg class="studio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(iconPaths[name] || iconPaths.image)+'</svg>'; }
  function setControl(element, text, name) {
    const clean = text.replace(/[↗↑↓←→✓☰]/g,'').replace(/\s*\+\s*$/,'').trim();
    if (!name) name = text === '↑' ? 'up' : text === '↓' ? 'down' : /^(Delete|Remove)/.test(clean) ? 'trash' : /^Edit/.test(clean) ? 'edit' : /^Add/.test(clean) ? 'plus' : /Upload|Choose images/.test(clean) ? 'upload' : /Export/.test(clean) ? 'download' : /Publish/.test(clean) ? 'publish' : /Done/.test(clean) ? 'check' : /Back/.test(clean) ? 'back' : /Cancel/.test(clean) ? 'close' : /cover/.test(clean) ? 'cover' : /password/.test(clean) ? 'lock' : /Sign out/.test(clean) ? 'logout' : /Sign in/.test(clean) ? 'external' : /View|Open|↗/.test(text) ? 'external' : null;
    element.innerHTML = (name ? icon(name) : '') + (clean ? '<span class="action-label">'+escape(clean)+'</span>' : '');
    if (!clean && name) element.setAttribute('aria-label',name === 'up' ? 'Move up' : name === 'down' ? 'Move down' : 'Toggle navigation');
  }
  document.querySelectorAll('[data-icon]').forEach(element => setControl(element,element.textContent,element.dataset.icon));
  function notify(message, error = false) {
    const el = $('#notice'); el.textContent = message; el.className = 'notice' + (error ? ' error' : ''); el.hidden = false;
    clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { el.hidden = true; }, error ? 12000 : 5000);
  }
  function setDirty() { dirty = true; status(); }
  function status() {
    $('#save-state').textContent = uploadCount ? 'Uploading media…' : dirty ? 'Unpublished changes' : 'All changes published';
    $('#publish').disabled = publishing || uploadCount > 0;
    setControl($('#publish'),publishing ? 'Publishing…' : 'Publish changes','publish');
  }
  function confirmAction(title, message, action = 'Delete') {
    const dialog = $('#confirm-dialog');
    $('#confirm-title').textContent = title; $('#confirm-message').textContent = message;
    setControl(dialog.querySelector('.danger'),action,'trash');
    dialog.returnValue = ''; dialog.showModal();
    return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true }));
  }
  function heading(title, description, action) {
    const element = document.createElement('div'); element.className = 'page-heading';
    element.innerHTML = '<div><p class="eyebrow">PORTFOLIO STUDIO</p><h1>' + escape(title) + '</h1><p>' + escape(description) + '</p></div>';
    if (action) element.appendChild(action);
    return element;
  }
  function button(text, className, handler) {
    const el = document.createElement('button'); el.type = 'button'; el.className = className; setControl(el,text); el.addEventListener('click', handler); return el;
  }
  function updateNavigation() {
    $('#navigation').replaceChildren();
    Object.entries(titles).forEach(([key, title], index) => {
      const el = button('', 'nav-button' + (key === active ? ' active' : ''), () => navigate(key));
      el.innerHTML = icon(icons[index]) + '<span>' + escape(title) + '</span>';
      if (key === active) el.setAttribute('aria-current', 'page');
      $('#navigation').appendChild(el);
    });
  }
  function navigate(key) {
    if (uploadCount) { notify('Wait for the current upload to finish before changing sections.', true); return; }
    active = key; editing = null;
    $('#breadcrumb').textContent = titles[key]; $('#editor').replaceChildren();
    $('.sidebar').classList.remove('open'); $('#menu-toggle').setAttribute('aria-expanded', 'false');
    updateNavigation();
    if (key === 'overview') renderOverview();
    else if (key === 'account') renderAccount();
    else if (key === 'media') renderMedia();
    else renderSection(key);
    window.scrollTo(0, 0);
  }
  function renderOverview() {
    const editor = $('#editor');
    const badge = document.createElement('span'); badge.className = 'badge'; badge.innerHTML = '<span class="status-dot" aria-hidden="true"></span>Studio connected';
    editor.appendChild(heading('Welcome to your studio', 'A little space to keep your creative world up to date.', badge));
    const metrics = document.createElement('div'); metrics.className = 'metrics';
    for (const [label, count, note] of [['ARTWORKS', content.collections.artworks.length, 'Works in your collection'], ['EXHIBITIONS', content.collections.exhibitions.length, 'Places your work has travelled'], ['AWARDS', content.collections.awards.length, 'Moments of recognition']]) {
      const el = document.createElement('div'); el.className = 'metric'; el.innerHTML = '<span class="metric-icon">'+icon(label==='ARTWORKS'?'image':label==='EXHIBITIONS'?'gallery':'award')+'</span><span>' + label + '</span><b>' + count + '</b><span>' + note + '</span>'; metrics.appendChild(el);
    }
    editor.appendChild(metrics);
    const grid = document.createElement('div'); grid.className = 'overview-grid';
    grid.innerHTML = '<section class="card"><h3>Make it yours</h3><p>Choose a section to update its words, images and details.</p><div class="section-grid" id="quick-sections"></div></section><div><section class="studio-note"><p class="eyebrow">YOUR NEXT CHAPTER</p><h2>Give a new work<br>a place to belong.</h2><p>Add a painting, share its story and let your collection grow.</p><div id="quick-add"></div></section><section class="card" style="margin-top:20px"><h3>Before you publish</h3><p>Edits stay in this browser tab until Publish changes is selected. Uploaded files are stored immediately. Publish when the content is ready for visitors.</p><p>Keep an occasional copy of your published content.</p><div id="export-slot"></div></section></div>';
    editor.appendChild(grid);
    for (const key of ['home', 'about', 'artworks', 'exhibitions', 'awards', 'contact']) {
      const el = button(titles[key] + '  ↗', 'section-link', () => navigate(key)); $('#quick-sections').appendChild(el);
    }
    $('#quick-add').appendChild(button('Add artwork +', 'primary', () => { navigate('artworks'); addItem('artworks'); }));
    $('#export-slot').appendChild(button('Export content backup ↓', 'secondary', exportContent));
    if (version === null) {
      const note = document.createElement('div'); note.className = 'setup-message'; note.textContent = 'Your database is ready. The first publish will save your existing portfolio content and an empty artwork gallery. Add your new artworks whenever you are ready.'; editor.prepend(note);
    }
  }
  function exportContent() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'kasvitha-content-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function groupCollections(key) {
    return Object.keys(defaults.schema.collections).filter(name => name === key || defaults.static[name]?.group === key);
  }
  let fieldId = 0;
  function renderField(definition, values, onChange) {
    if (definition.key === 'src' && definition.type === 'image' && Object.prototype.hasOwnProperty.call(values, 'h')) return renderArtworkImages(values);
    const wrap = document.createElement('div'); wrap.className = 'field' + (definition.type === 'textarea' || definition.type === 'image' || definition.type === 'link' ? ' wide' : '');
    const id = 'input-' + (++fieldId);
    const label = document.createElement('label'); label.className = 'field-label'; label.htmlFor = id; label.textContent = definition.label; wrap.appendChild(label);
    let input;
    if (definition.type === 'textarea') input = document.createElement('textarea');
    else if (definition.type === 'category' || definition.country) {
      input = document.createElement('select');
      const categories = definition.country ? ['India', 'Sri Lanka', 'Nepal'].map(id => ({ id, label: id })) : cms.getCategories(content);
      categories.forEach(category => { const option = document.createElement('option'); option.value = category.id; option.textContent = category.label; input.appendChild(option); });
      if (definition.type === 'category') { const option = document.createElement('option'); option.value = '__add_category__'; option.textContent = '+ Add new category…'; input.appendChild(option); }
    } else {
      input = document.createElement('input'); input.type = ['number', 'email', 'url'].includes(definition.type) ? definition.type : 'text';
      if (definition.type === 'number') { input.min = '0'; input.step = 'any'; }
    }
    input.id = id; input.value = values[definition.key] ?? ''; input.dataset.field = definition.key;
    input.addEventListener('input', () => {
      if (definition.type === 'category' && input.value === '__add_category__') {
        input.value = values[definition.key]; categoryEditor.hidden = false; categoryName.focus(); return;
      }
      values[definition.key] = definition.type === 'number' ? Number(input.value) : input.value;
      if (definition.type === 'category' && 'cat' in values) values.cat = cms.getCategories(content).find(category => category.id === input.value)?.label || input.value;
      onChange?.(definition.key); setDirty();
    });
    wrap.appendChild(input);
    let categoryEditor, categoryName;
    if (definition.type === 'category') {
      categoryEditor = document.createElement('div'); categoryEditor.className = 'category-editor'; categoryEditor.hidden = true;
      const nameLabel = document.createElement('label'); nameLabel.className = 'field-label'; nameLabel.textContent = 'New category name'; nameLabel.htmlFor = id + '-new';
      categoryName = document.createElement('input'); categoryName.id = id + '-new'; categoryName.type = 'text'; categoryName.maxLength = 80; categoryName.placeholder = 'e.g. Sculpture';
      const error = document.createElement('p'); error.className = 'upload-error helper'; error.setAttribute('role', 'alert');
      const add = () => {
        const label = categoryName.value.trim().replace(/\s+/g, ' ');
        error.textContent = '';
        if (!label || label.length > 80) { error.textContent = 'Enter a category name between 1 and 80 characters.'; return; }
        const existing = cms.getCategories(content);
        if (existing.some(category => category.label.toLowerCase() === label.toLowerCase())) { error.textContent = 'This category already exists. Choose it from the dropdown.'; return; }
        if ((content.settings.artworkCategories || []).length >= 100) { error.textContent = 'A maximum of 100 custom categories is supported.'; return; }
        let base = label.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
        if (!/^[a-z]/.test(base)) base = 'category-' + (base || crypto.randomUUID().slice(0, 8));
        let categoryId = base, suffix = 2;
        while (existing.some(category => category.id === categoryId)) categoryId = base + '-' + suffix++;
        if (!content.settings.artworkCategories) content.settings.artworkCategories = [];
        content.settings.artworkCategories.push({ id: categoryId, label });
        const option = document.createElement('option'); option.value = categoryId; option.textContent = label; input.insertBefore(option, input.lastElementChild);
        input.value = categoryId; values[definition.key] = categoryId; values.cat = label;
        categoryEditor.hidden = true; categoryName.value = ''; onChange?.(definition.key); setDirty(); input.focus();
        notify('Category added. Publish changes to show it on the gallery.');
      };
      categoryName.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); add(); } });
      categoryEditor.append(nameLabel, categoryName, button('Add category', 'primary', add), button('Cancel', 'quiet', () => { categoryEditor.hidden = true; error.textContent = ''; input.focus(); }), error);
      wrap.appendChild(categoryEditor);
    }
    const isPDF = definition.type === 'link' && /\.pdf(?:$|\?)/i.test(String(values[definition.key]));
    if (definition.type === 'image' || isPDF) {
      let preview;
      if (!isPDF) {
        preview = document.createElement('img'); preview.className = 'image-preview'; preview.alt = 'Image preview';
        if (cms.safeURL(String(input.value), true)) preview.src = input.value; else preview.hidden = true;
        preview.addEventListener('error', () => { preview.hidden = true; }); wrap.insertBefore(preview, input);
        input.addEventListener('change', () => { if (cms.safeURL(input.value, true)) { preview.src = input.value; preview.hidden = false; } });
      }
      const row = document.createElement('div'); row.className = 'upload-row';
      const uploadLabel = document.createElement('label'); uploadLabel.className = 'secondary file-label'; setControl(uploadLabel,isPDF ? 'Upload PDF' : 'Upload image','upload');
      const file = document.createElement('input'); file.type = 'file'; file.accept = isPDF ? 'application/pdf' : 'image/jpeg,image/png,image/webp'; file.setAttribute('aria-label', isPDF ? 'Upload PDF' : 'Upload image');
      uploadLabel.appendChild(file); row.appendChild(uploadLabel); wrap.appendChild(row);
      const hint = document.createElement('small'); hint.textContent = isPDF ? 'PDF · up to 10 MB. Publish to update the download link.' : 'JPEG, PNG or WebP. Images are resized to 2000px and optimised before upload.'; wrap.appendChild(hint);
      file.addEventListener('change', async () => {
        if (!file.files[0]) return;
        if (uploadCount || publishing) { notify('Wait for the current upload or publish to finish.', true); file.value = ''; return; }
        uploadCount++; status(); file.disabled = true;
        try {
          const result = await uploadFile(file.files[0], isPDF);
          const previousURL = values[definition.key];
          values[definition.key] = result.url; input.value = result.url;
          if (preview) { preview.src = result.url; preview.hidden = false; }
          if (isPDF) {
            // All existing CV and research-copy links use the same uploaded CV.
            defaults.schema.fields.filter(f => f.type === 'link' && content.fields[f.key] === previousURL).forEach(f => { content.fields[f.key] = result.url; });
            Object.values(defaults.static).forEach((staticDefinition) => {
              const collectionKey = Object.keys(defaults.static).find(key => defaults.static[key] === staticDefinition);
              content.collections[collectionKey].forEach(item => staticDefinition.fields[item.template].filter(f => f.type === 'link').forEach(f => { if (item.values[f.key] === previousURL) item.values[f.key] = result.url; }));
            });
          }
          onChange?.(definition.key); setDirty(); notify('File uploaded. Publish changes to update the portfolio.');
        } catch (error) { notify(error.message, true); }
        finally { file.disabled = false; file.value = ''; uploadCount--; status(); }
      });
    }
    return wrap;
  }
  function renderArtworkImages(artwork) {
    const wrap = document.createElement('section'); wrap.className = 'field wide artwork-photos';
    wrap.innerHTML = '<h3>Painting photos</h3><p class="helper">Add different angles or close-ups of this same painting. All photos share the title, category and details above. The first photo is the gallery cover.</p>';
    let photos = cms.getArtworkImages(artwork).map(clone);
    const pickerLabel = document.createElement('label'); pickerLabel.className = 'secondary file-label'; setControl(pickerLabel,'Upload photos','upload');
    const picker = document.createElement('input'); picker.type = 'file'; picker.multiple = true; picker.setAttribute('multiple',''); picker.accept = 'image/jpeg,image/png,image/webp'; picker.setAttribute('aria-label','Upload photos of this painting'); pickerLabel.appendChild(picker); wrap.appendChild(pickerLabel);
    const hint = document.createElement('p'); hint.className = 'helper'; hint.textContent = 'Up to 20 photos per painting · JPEG, PNG or WebP · 10 MB per original. Originals are preserved unchanged; the gallery uses optimised previews.'; wrap.appendChild(hint);
    const progress = document.createElement('p'); progress.setAttribute('role','status'); progress.setAttribute('aria-live','polite'); wrap.appendChild(progress);
    const errors = document.createElement('ul'); errors.className = 'upload-results upload-error'; wrap.appendChild(errors);
    const grid = document.createElement('div'); grid.className = 'photo-grid'; wrap.appendChild(grid);
    function syncCover() {
      artwork.images = photos;
      const cover = photos[0];
      artwork.src = cover?.src || ''; artwork.h = cover?.h || 400;
      for (const key of ['originalSrc','originalName','originalBytes']) {
        if (cover?.[key] !== undefined) artwork[key] = cover[key]; else delete artwork[key];
      }
      const height = $('#editor [data-field="h"]'); if(height) height.value = artwork.h;
      setDirty();
    }
    function renderPhotos() {
      grid.replaceChildren();
      photos.forEach((photo,index) => {
        const tile = document.createElement('article'); tile.className = 'photo-tile';
        const image = document.createElement('img'); image.src = photo.src; image.alt = (artwork.t || 'Painting') + ' — photo ' + (index+1); tile.appendChild(image);
        const caption = document.createElement('p'); caption.className = 'helper'; caption.textContent = (index === 0 ? 'Cover photo' : 'Photo '+(index+1)) + (photo.originalName ? ' · '+photo.originalName : ''); tile.appendChild(caption);
        const actions = document.createElement('div'); actions.className = 'item-actions';
        if(index > 0) actions.appendChild(button('Set as cover','secondary',() => { photos.unshift(photos.splice(index,1)[0]); syncCover(); renderPhotos(); }));
        for(const [label,offset] of [['↑',-1],['↓',1]]) {
          const move = button(label,'secondary',() => { [photos[index],photos[index+offset]]=[photos[index+offset],photos[index]]; syncCover(); renderPhotos(); });
          move.disabled = index+offset < 0 || index+offset >= photos.length; move.setAttribute('aria-label',offset<0?'Move photo up':'Move photo down'); actions.appendChild(move);
        }
        actions.appendChild(button('Remove','danger',async () => {
          if(await confirmAction('Remove this photo?','The photo will be removed from this painting when published. Its files remain in the media library.','Remove')) { photos.splice(index,1); syncCover(); renderPhotos(); }
        }));
        if(uploadCount) actions.querySelectorAll('button').forEach(el => { el.disabled=true; });
        tile.appendChild(actions);
        if(photo.originalSrc) { const original=document.createElement('a'); original.href=photo.originalSrc; original.target='_blank'; original.rel='noopener'; original.className='helper icon-link'; setControl(original,'View original','external'); tile.appendChild(original); }
        grid.appendChild(tile);
      });
      if(!photos.length) { const empty=document.createElement('p'); empty.className='helper'; empty.textContent='No photos yet. Select all the angles of this painting together.'; grid.appendChild(empty); }
    }
    renderPhotos();
    picker.addEventListener('change',async () => {
      const files=Array.from(picker.files || []); if(!files.length) return;
      if(uploadCount || publishing) { notify('Wait for the current upload or publish to finish.',true); picker.value=''; return; }
      if(photos.length+files.length>20) { notify('A painting can have up to 20 photos. Remove a photo or select fewer files.',true); picker.value=''; return; }
      uploadCount++; status(); picker.disabled=true; renderPhotos(); errors.replaceChildren(); let added=0;
      try {
        for(let index=0;index<files.length;index++) {
          const file=files[index]; progress.textContent='Uploading photo '+(index+1)+' of '+files.length+': '+file.name;
          try {
            const result=await uploadFile(file,false,true);
            photos.push({src:result.url,originalSrc:result.originalURL,originalName:result.originalName,originalBytes:result.originalBytes,h:Math.max(1,Math.round(result.height/result.width*400))});
            syncCover(); added++;
          } catch(error) { const row=document.createElement('li'); row.textContent=file.name+': '+error.message; errors.appendChild(row); }
        }
        progress.textContent=added+' of '+files.length+' photos added to this painting. '+(added<files.length?'Select failed files again to retry. ':'')+'Publish changes when ready.';
      } finally { uploadCount--; status(); picker.disabled=false; picker.value=''; renderPhotos(); }
    });
    return wrap;
  }
  async function uploadFile(file, pdf, preserveOriginal = false) {
    if (file.size > (pdf || preserveOriginal ? 10 : 25) * 1024 * 1024) throw new Error(pdf ? 'PDF must be smaller than 10 MB.' : preserveOriginal ? 'Original image must be 10 MB or smaller (current storage bucket limit). The file will not be recompressed to fit.' : 'Image must be smaller than 25 MB.');
    let body = file, width, height, extension = 'pdf';
    if (pdf) {
      const magic = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
      if (magic !== '%PDF-') throw new Error('Choose a valid PDF file.');
    } else {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP image.');
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
      width = Math.max(1, Math.round(bitmap.width * scale)); height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height); bitmap.close();
      body = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .86));
      if (!body) throw new Error('Image could not be processed. Try another file.');
      extension = body.type === 'image/webp' ? 'webp' : 'png';
    }
    const id = crypto.randomUUID();
    const path = (pdf ? 'documents/' : 'images/') + id + '.' + extension;
    let originalPath;
    if (preserveOriginal) {
      const originalExtension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
      originalPath = 'originals/' + id + '.' + originalExtension;
      const original = await client.storage.from(config.bucket).upload(originalPath, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
      if (original.error) throw new Error('Original upload failed: ' + original.error.message);
    }
    const { error } = await client.storage.from(config.bucket).upload(path, body, { contentType: pdf ? 'application/pdf' : body.type, cacheControl: '31536000', upsert: false });
    if (error) {
      if (originalPath) {
        try {
          const cleanup = await client.storage.from(config.bucket).remove([originalPath]);
          if (cleanup.error) throw cleanup.error;
        } catch (_) { throw new Error('Preview upload failed: ' + error.message + '. An unused original remains in Media library; remove it there.'); }
      }
      throw new Error('Upload failed: ' + error.message);
    }
    return { url: client.storage.from(config.bucket).getPublicUrl(path).data.publicUrl, width, height,
      originalURL: originalPath ? client.storage.from(config.bucket).getPublicUrl(originalPath).data.publicUrl : undefined,
      originalName: preserveOriginal ? file.name : undefined, originalBytes: preserveOriginal ? file.size : undefined };
  }

  function renderSection(key) {
    const editor = $('#editor');
    const collections = groupCollections(key);
    editor.appendChild(heading(titles[key], key === 'artworks' ? 'A home for your paintings, studies and experiments.' : 'Update this section, then publish your changes when ready.'));
    const fields = key === 'settings' ? defaults.schema.settings : defaults.schema.fields.filter(field => field.group === key);
    if (fields.length) {
      const card = document.createElement('section'); card.className = 'card';
      const title = document.createElement('h3'); title.textContent = key === 'settings' ? 'Search & website settings' : 'Section content'; card.appendChild(title);
      const grid = document.createElement('div'); grid.className = 'field-grid';
      fields.forEach(field => grid.appendChild(renderField(field, key === 'settings' ? content.settings : content.fields)));
      card.appendChild(grid); editor.appendChild(card);
    }
    collections.forEach(collectionKey => renderCollection(collectionKey, editor));
    if (key === 'branding') {
      const card = document.createElement('section'); card.className = 'card'; card.innerHTML = '<h3>CV download</h3><p>Upload a replacement CV here. Website links using the current CV will update together when changes are published.</p>';
      const cvField = defaults.schema.fields.find(f => f.type === 'link' && /\.pdf(?:$|\?)/i.test(String(content.fields[f.key])));
      if (cvField) card.appendChild(renderField({ ...cvField, label: 'CV PDF' }, content.fields));
      editor.appendChild(card);
    }
  }
  function itemTitle(key, item) {
    if (!defaults.schema.collections[key].static) return item.t || item.title || 'Untitled ' + key.replace(/s$/, '');
    const fields = defaults.static[key].fields[item.template];
    const heading = fields.find(f => f.label === 'Heading') || fields.find(f => f.label === 'Caption') || fields[0];
    return item.values[heading.key] || 'Untitled item';
  }
  function renderCollection(key, parent) {
    const definition = defaults.schema.collections[key];
    const section = document.createElement('section'); section.dataset.collection = key;
    const toolbar = document.createElement('div'); toolbar.className = 'toolbar';
    const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Search ' + definition.label.toLowerCase() + '…'; search.setAttribute('aria-label', search.placeholder); toolbar.appendChild(search);
    toolbar.appendChild(button('Add ' + (key === 'artworks' ? 'artwork' : 'item') + ' +', 'primary', () => addItem(key)));
    const count = document.createElement('span'); count.className = 'count'; count.textContent = content.collections[key].length + ' items'; toolbar.appendChild(count); section.appendChild(toolbar);
    const list = document.createElement('div'); list.className = key === 'artworks' ? 'items-grid' : ''; section.appendChild(list);
    function render(query = '') {
      list.replaceChildren(); let matched = 0;
      content.collections[key].forEach((item, index) => {
        if (query && !JSON.stringify(item).toLowerCase().includes(query)) return;
        matched++;
        const card = document.createElement('article'); card.className = key === 'artworks' ? 'card art-card' : 'card list-item';
        if (key === 'artworks') {
          const image = document.createElement('img'); image.alt = item.t; image.loading = 'lazy'; if (cms.safeURL(item.src, true)) image.src = item.src;
          image.addEventListener('error', () => { image.removeAttribute('src'); image.alt = 'Upload an artwork image'; }); card.appendChild(image);
          const body = document.createElement('div'); body.className = 'art-body'; body.innerHTML = '<small>' + escape(item.cat) + ' · ' + escape(item.y) + ' · ' + cms.getArtworkImages(item).length + ' photos</small><h3>' + escape(itemTitle(key, item)) + '</h3><p>' + escape(item.m || 'Add medium and dimensions') + '</p>'; card.appendChild(body);
          body.appendChild(itemActions(key, index));
        } else {
          card.innerHTML = '<span class="item-number">' + String(index + 1).padStart(2, '0') + '</span><div class="item-copy"><h3>' + escape(itemTitle(key, item)) + '</h3><p>' + escape(item.y || item.description || item.d || Object.values(item.values || {}).slice(1).join(' · ')) + '</p></div>';
          card.appendChild(itemActions(key, index));
        }
        list.appendChild(card);
      });
      if (!matched) {
        const empty = document.createElement('div'); empty.className = 'empty-state'; empty.style.gridColumn = '1 / -1';
        empty.innerHTML = '<div class="empty-icon">'+icon('images')+'</div><h2>' + (query ? 'No matching items' : key === 'artworks' ? 'Your collection starts here' : 'A new space to fill') + '</h2><p>' + (query ? 'Try a different search.' : key === 'artworks' ? 'Upload your first artwork and share its story.' : 'Add the first item to this section.') + '</p>';
        if (!query) empty.appendChild(button('Add ' + (key === 'artworks' ? 'artwork' : 'item') + ' +', 'primary', () => addItem(key))); list.appendChild(empty);
      }
    }
    render(); search.addEventListener('input', () => render(search.value.trim().toLowerCase())); parent.appendChild(section);
  }
  function itemActions(key, index) {
    const actions = document.createElement('div'); actions.className = 'item-actions';
    actions.appendChild(button('Edit ↗', 'secondary', () => editItem(key, index)));
    for (const [label, offset] of [['↑', -1], ['↓', 1]]) {
      const el = button(label, 'secondary', () => {
        const items = content.collections[key]; [items[index], items[index + offset]] = [items[index + offset], items[index]]; setDirty(); navigate(active);
      });
      el.disabled = index + offset < 0 || index + offset >= content.collections[key].length; el.setAttribute('aria-label', offset < 0 ? 'Move item up' : 'Move item down'); actions.appendChild(el);
    }
    actions.appendChild(button('Delete', 'danger', async () => {
      if (await confirmAction('Delete this item?', '“' + itemTitle(key, content.collections[key][index]) + '” will be removed when changes are published. Its uploaded file stays in the media library.')) {
        content.collections[key].splice(index, 1); setDirty(); navigate(active);
      }
    }));
    return actions;
  }
  function addItem(key) {
    if (uploadCount) { notify('Wait for the current upload to finish.', true); return; }
    const definition = defaults.schema.collections[key]; let item;
    if (definition.static) {
      const fields = defaults.static[key].fields[0]; const template = defaults.content.collections[key][0];
      item = clone(template); fields.forEach(field => { if (!['link', 'image'].includes(field.type)) item.values[field.key] = field.type === 'number' ? 0 : ''; });
    } else {
      item = Object.fromEntries(definition.fields.map(field => [field.key, field.type === 'number' ? 400 : '']));
      if (key === 'artworks') { item.c = 'oil'; item.cat = 'Oil Painting'; item.y = String(new Date().getFullYear()); }
      if (key === 'exhibitions') item.c = 'Sri Lanka';
    }
    content.collections[key].push(item); setDirty(); editItem(key, content.collections[key].length - 1);
  }
  function editItem(key, index) {
    if (uploadCount) { notify('Wait for the current upload to finish.', true); return; }
    editing = { key, index };
    const definition = defaults.schema.collections[key], item = content.collections[key][index];
    const values = definition.static ? item.values : item;
    const fields = definition.static ? defaults.static[key].fields[item.template] : definition.fields;
    const editor = $('#editor'); editor.replaceChildren();
    editor.appendChild(heading('Edit ' + (key === 'artworks' ? 'artwork' : 'item'), 'Changes remain unpublished until Publish changes is selected.'));
    const panel = document.createElement('div'); panel.className = 'editor-panel'; panel.appendChild(button('← Back to ' + definition.label.toLowerCase(), 'secondary', () => navigate(active)));
    const card = document.createElement('div'); card.className = 'card field-grid';
    fields.filter(field => key !== 'artworks' || field.key !== 'h').forEach(field => {
      const def = key === 'exhibitions' && field.key === 'c' ? { ...field, country: true } : field;
      card.appendChild(renderField(def, values, changed => {
        if (changed === 'c' && key === 'artworks') { const input = card.querySelector('[data-field="cat"]'); if (input) input.value = values.cat; }
      }));
    });
    panel.appendChild(card);
    const actions = document.createElement('div'); actions.className = 'edit-actions'; actions.appendChild(button('Done editing ✓', 'primary', () => navigate(active))); actions.appendChild(button('View portfolio ↗', 'secondary', () => window.open('/', '_blank', 'noopener'))); panel.appendChild(actions); editor.appendChild(panel);
  }
  async function publish() {
    if (uploadCount || publishing) return;
    try {
      cms.validate(content, defaults);
      if (JSON.stringify(content).length > 5000000) throw new Error('Content is too large. Keep images in media storage, not in text fields.');
      publishing = true; status();
      const snapshot = clone(content);
      let result;
      if (version === null) result = await client.from('portfolio_content').insert({ id: 'main', content: snapshot }).select('version,updated_at').single();
      else result = await client.from('portfolio_content').update({ content: snapshot }).eq('id', 'main').eq('version', version).select('version,updated_at').maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw new Error('Another tab or admin published a newer version. Export your draft, then sign out and sign in to load the latest content.');
      version = result.data.version; dirty = JSON.stringify(snapshot) !== JSON.stringify(content);
      notify('Portfolio published. Visitors will see your updates on their next page load.');
    } catch (error) { notify('Could not publish: ' + error.message, true); }
    finally { publishing = false; status(); }
  }
  function renderAccount() {
    $('#editor').appendChild(heading('Account', 'Keep your studio access private.'));
    const emailForm = document.createElement('form'); emailForm.className = 'card account-form'; emailForm.id = 'change-email-form';
    emailForm.innerHTML = '<h3>Change login email</h3><p>Update the email used to sign in to this admin account.</p><div class="field"><label class="field-label" for="current-email">Current email</label><input type="email" id="current-email" autocomplete="username" readonly></div><div class="field"><label class="field-label" for="new-email">New email / Gmail</label><input type="email" id="new-email" autocomplete="email" maxlength="254" required></div><div class="field"><label class="field-label" for="confirm-email">Confirm new email</label><input type="email" id="confirm-email" autocomplete="off" maxlength="254" required></div><button class="primary" type="submit">Update email</button><p id="email-change-status" class="helper" role="status" aria-live="polite" style="margin-top:16px"></p><p class="helper">Follow the confirmation emails sent by Supabase. The current email remains active until verification is complete. Portfolio content and admin access stay with this account.</p><button type="button" class="quiet" id="check-email-change">Check verification status</button>';
    const currentEmail = emailForm.querySelector('#current-email'); currentEmail.value = user.email;
    const emailStatus = emailForm.querySelector('#email-change-status');
    if (user.new_email) emailStatus.textContent = 'Pending verification: ' + user.new_email + '. Check the current and new inboxes for confirmation instructions.';
    setControl(emailForm.querySelector('button[type="submit"]'),'Update email','mail');
    emailForm.addEventListener('submit',async event => {
      event.preventDefault();
      const nextEmail = emailForm.querySelector('#new-email').value.trim();
      const confirmation = emailForm.querySelector('#confirm-email').value.trim();
      emailStatus.textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail) || nextEmail.length>254) { emailStatus.textContent='Enter a valid new email address.'; return; }
      if (nextEmail.toLowerCase() !== confirmation.toLowerCase()) { emailStatus.textContent='The new email addresses do not match.'; return; }
      if (nextEmail.toLowerCase() === user.email.toLowerCase()) { emailStatus.textContent='Enter an email different from the current email.'; return; }
      const submit = emailForm.querySelector('button[type="submit"]'); submit.disabled=true;
      try {
        const verified = await client.auth.getUser(); if(verified.error) throw verified.error;
        if(!verified.data.user || verified.data.user.id !== user.id) throw new Error('Your session changed. Sign in again before changing the email.');
        if(verified.data.user.email.toLowerCase() !== user.email.toLowerCase()) throw new Error('Your login email has already changed. Check verification status before continuing.');
        const {data,error} = await client.auth.updateUser({email:nextEmail},{emailRedirectTo:window.location.origin+'/kasvithaadmin/'});
        if(error) throw error;
        if(data?.user) user=data.user;
        currentEmail.value=user.email; $('#account').textContent=user.email;
        emailForm.querySelector('#new-email').value=''; emailForm.querySelector('#confirm-email').value='';
        if(user.email.toLowerCase()===nextEmail.toLowerCase()) emailStatus.textContent='Login email updated. Use '+user.email+' next time you sign in.';
        else emailStatus.textContent='Email change requested for '+nextEmail+'. Check the current and new inboxes and complete the confirmation instructions. Continue using '+user.email+' until verified.';
      } catch(error) { emailStatus.textContent='Email change failed: '+error.message; }
      finally { submit.disabled=false; }
    });
    emailForm.querySelector('#check-email-change').addEventListener('click',async event => {
      const control=event.currentTarget; control.disabled=true;
      try {
        const {data,error}=await client.auth.getUser(); if(error) throw error;
        if(!data.user || data.user.id!==user.id) throw new Error('Sign in again to check this account.');
        user=data.user; currentEmail.value=user.email; $('#account').textContent=user.email;
        const signedIn = $('#editor .signed-in-email'); if(signedIn) signedIn.textContent=user.email;
        emailStatus.textContent=user.new_email ? 'Pending verification: '+user.new_email+'. Follow the confirmation instructions in your inboxes.' : 'Current login email: '+user.email+'. No email change is pending.';
      } catch(error) { emailStatus.textContent='Could not check verification: '+error.message; }
      finally { control.disabled=false; }
    });
    $('#editor').appendChild(emailForm);
    const form = document.createElement('form'); form.className = 'card account-form';
    form.innerHTML = '<h3>Change password</h3><p>Signed in as <span class="signed-in-email">' + escape(user.email) + '</span></p><div class="field"><label class="field-label" for="new-password">New password</label><input type="password" id="new-password" minlength="12" autocomplete="new-password" required></div><div class="field"><label class="field-label" for="repeat-password">Confirm new password</label><input type="password" id="repeat-password" minlength="12" autocomplete="new-password" required></div><button class="primary" type="submit">Update password</button><p class="helper" style="margin-top:16px">Use at least 12 characters. If access is lost, reset the user from the Supabase Authentication dashboard.</p>';
    setControl(form.querySelector('button[type="submit"]'),'Update password','lock');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if ($('#new-password').value !== $('#repeat-password').value) { notify('The passwords do not match.', true); return; }
      const submit = form.querySelector('button'); submit.disabled = true;
      try {
        const { error } = await client.auth.updateUser({ password: $('#new-password').value }); if (error) throw error;
        form.reset(); notify('Password updated.');
      } catch (error) { notify(error.message, true); } finally { submit.disabled = false; }
    });
    $('#editor').appendChild(form);
    const card = document.createElement('div'); card.className = 'card'; card.innerHTML = '<h3>Content backup</h3><p>Download a copy of all current text and artwork details. Media files are stored separately in Supabase Storage.</p>'; card.appendChild(button('Export content backup ↓', 'secondary', exportContent)); $('#editor').appendChild(card);
  }
  async function renderMedia() {
    const editor = $('#editor'); editor.appendChild(heading('Media library', 'Uploaded images and PDFs. Remove unused files to free storage.'));
    const list = document.createElement('div'); list.className = 'items-grid'; list.textContent = 'Loading media…'; editor.appendChild(list);
    try {
      const files = [];
      for (const folder of ['images', 'originals', 'documents']) {
        let offset = 0;
        while (true) {
          const { data, error } = await client.storage.from(config.bucket).list(folder, { limit: 100, offset, sortBy: { column: 'created_at', order: 'desc' } });
          if (error) throw error;
          files.push(...data.filter(file => file.id).map(file => ({ ...file, path: folder + '/' + file.name })));
          if (data.length < 100) break; offset += 100;
        }
      }
      list.replaceChildren();
      if (!files.length) { list.className = 'empty-state'; list.textContent = 'No uploaded files yet. Upload an artwork image or CV from its editing section.'; }
      files.forEach(file => {
        const url = client.storage.from(config.bucket).getPublicUrl(file.path).data.publicUrl;
        const used = JSON.stringify(content).includes(url);
        const card = document.createElement('article'); card.className = 'card art-card';
        if (file.path.startsWith('images/')) { const image = document.createElement('img'); image.src = url; image.alt = 'Uploaded portfolio preview'; image.loading = 'lazy'; card.appendChild(image); }
        const body = document.createElement('div'); body.className = 'art-body'; body.innerHTML = '<small>' + (file.path.startsWith('originals/') ? 'ORIGINAL · ' : '') + (used ? 'IN CURRENT CONTENT' : 'UNUSED IN DRAFT') + '</small><p style="overflow-wrap:anywhere;margin-top:12px">' + escape(file.name) + '</p>';
        const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.className = 'secondary icon-link'; setControl(link,'Open','external'); body.appendChild(link);
        const remove = button('Delete file', 'danger', async () => {
          if (!(await confirmAction('Permanently delete file?', 'This removes the uploaded file from storage. This cannot be undone.'))) return;
          remove.disabled = true;
          try {
            const { data, error } = await client.from('portfolio_content').select('content').eq('id', 'main').maybeSingle();
            if (error) throw error;
            if (JSON.stringify(content).includes(url) || (data && JSON.stringify(data.content).includes(url))) throw new Error('This file is used by the draft or published portfolio. Replace or remove those references and publish first.');
            const result = await client.storage.from(config.bucket).remove([file.path]); if (result.error) throw result.error;
            card.remove(); notify('Unused file removed.');
          } catch (error) { notify(error.message, true); } finally { remove.disabled = false; }
        });
        remove.disabled = used; body.appendChild(remove); card.appendChild(body); list.appendChild(card);
      });
    } catch (error) { list.className = 'setup-message'; list.textContent = 'Could not load media: ' + error.message; }
  }
  async function loadStudio(session) {
    const signedInUser = session?.user;
    if (!signedInUser) throw new Error('Sign-in did not return a valid session. Please try again.');
    const membership = await client.from('portfolio_admins').select('user_id').eq('user_id', signedInUser.id).maybeSingle();
    if (membership.error) throw new Error('Admin access could not be checked. Run supabase/setup.sql first. ' + membership.error.message);
    if (!membership.data) throw new Error('This account has no admin access. Add its user ID to portfolio_admins using the setup guide.');
    const result = await client.from('portfolio_content').select('content,version').eq('id', 'main').maybeSingle();
    if (result.error) throw new Error('Content could not load. Check the SQL setup. ' + result.error.message);
    if (result.data) { content = clone(cms.validate(result.data.content, defaults)); version = result.data.version; }
    else { content = clone(defaults.content); version = null; }
    user = signedInUser; dirty = false;
    $('#account').textContent = user.email; $('#login-view').hidden = true; $('#studio').hidden = false; $('#password').value = ''; navigate('overview'); status();
  }
  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault(); $('#login-error').textContent = ''; $('#login-button').disabled = true;
    try {
      if (!client || !defaults) throw new Error('Studio is still loading. Check your connection and try again.');
      const { data, error } = await client.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value }); if (error) throw error;
      await loadStudio(data.session);
    } catch (error) {
      // Failed studio loading is not a session-expiry error. Clear local state
      // before sign-out so SIGNED_OUT cannot replace the original diagnosis.
      user = null; content = null; dirty = false;
      $('#studio').hidden = true; $('#login-view').hidden = false;
      $('#editor').replaceChildren();
      try { if (client) await client.auth.signOut(); } catch (_) { /* Keep the original sign-in error. */ }
      $('#login-error').textContent = error.message || 'Could not sign in. Please try again.';
    }
    finally { $('#login-button').disabled = false; }
  });
  $('#publish').addEventListener('click', publish);
  $('#logout').addEventListener('click', async () => {
    if (uploadCount || publishing) { notify('Wait until the current upload or publish finishes.', true); return; }
    if (dirty && !(await confirmAction('Discard unpublished changes?', 'Your unpublished text and artwork edits will be lost. Uploaded files remain in storage.', 'Discard and sign out'))) return;
    const { error } = await client.auth.signOut();
    if (error) { notify('Sign out failed: ' + error.message, true); return; }
    dirty = false; content = null; user = null; $('#studio').hidden = true; $('#login-view').hidden = false; $('#editor').replaceChildren(); $('#login-error').textContent = '';
  });
  $('#menu-toggle').addEventListener('click', () => { const open = $('.sidebar').classList.toggle('open'); $('#menu-toggle').setAttribute('aria-expanded', String(open)); });
  window.addEventListener('beforeunload', event => { if (dirty || uploadCount || publishing) { event.preventDefault(); event.returnValue = ''; } });
  (async () => {
    try {
      if (!window.supabase) throw new Error('The login library could not load. Check your internet connection and reload.');
      client = window.supabase.createClient(config.url, config.key, { auth: { storage: window.sessionStorage, storageKey: 'kasvitha-admin-session', detectSessionInUrl: false } });
      const response = await fetch('/assets/cms-defaults.json'); if (!response.ok) throw new Error('Default portfolio content could not load.'); defaults = await response.json();
      const { data, error } = await client.auth.getSession(); if (error) throw error;
      if (data.session) await loadStudio(data.session);
      client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT' && user) { user = null; $('#studio').hidden = true; $('#login-view').hidden = false; $('#login-error').textContent = 'Your session ended. Sign in again to continue.'; }
      });
    } catch (error) { $('#login-error').textContent = error.message; }
  })();
})();
