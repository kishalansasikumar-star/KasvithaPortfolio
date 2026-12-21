// DOM integration tests use a mocked Supabase service, never the live database.
// Install the disposable dependency: npm install --prefix .qa --ignore-scripts linkedom@0.18.12
// Run: node scripts/test-cms.cjs
const { parseHTML } = require('../.qa/node_modules/linkedom');
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const defaults = JSON.parse(fs.readFileSync('assets/cms-defaults.json', 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setImmediate(resolve));
let passed = 0;
function check(name, test) { test(); passed++; console.log('PASS ' + name); }
function create(html, options = {}) {
  const { window, document } = parseHTML(html);
  const callbacks = [];
  const location = { origin: 'http://localhost:4174', hash: '', href: 'http://localhost:4174/' };
  window.location = location;
  window.KASVITHA_CONFIG = { url: 'https://example.supabase.co', key: 'test-publishable', bucket: 'portfolio-media' };
  window.scrollTo = () => {}; window.open = () => {};
  window.sessionStorage = {}; window.matchMedia = query => ({ matches: query.includes('reduced-motion') });
  window.HTMLElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  window.HTMLElement.prototype.close = function (value) { this.returnValue = value; this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
  // Linkedom's select.value is read-only; browser selects support assigning a value.
  Object.defineProperty(window.HTMLSelectElement.prototype, 'value', { configurable: true,
    get() { return this.getAttribute('data-test-value') || this.querySelector('option')?.value || ''; },
    set(value) { this.setAttribute('data-test-value', value); }
  });
  let db = options.content ? { content: clone(options.content), version: 1 } : null;
  const state = { member: options.member !== false, conflict: false, published: 0, uploads: [], uploadedBodies: [], removed: [], failPreview: false, authUser: {id:'admin-id',email:'admin@example.com'}, authRequests: [], authError: null, db: () => db };
  const client = {
    auth: {
      getSession: async () => ({ data: { session: options.noSession ? null : { user: { id: 'admin-id', email: 'admin@example.com' } } } }),
      signInWithPassword: async () => ({ data: { session: { user: { id: 'admin-id', email: 'admin@example.com' } } } }),
      getUser: async () => ({data:{user:clone(state.authUser)},error:null}),
      signOut: async () => { state.authListener?.('SIGNED_OUT'); return { error: null }; }, onAuthStateChange: callback => { state.authListener=callback; return {}; }, updateUser: async (attributes, options) => {
        state.authRequests.push({attributes,options});
        if(state.authError) return {data:{user:null},error:{message:state.authError}};
        if(attributes.email) state.authUser.new_email=attributes.email;
        return {data:{user:clone(state.authUser)},error:null};
      }
    },
    from(table) {
      let operation = 'select', payload;
      const chain = { select() { return chain; }, eq() { return chain; },
        insert(value) { operation = 'insert'; payload = value; return chain; },
        update(value) { operation = 'update'; payload = value; return chain; },
        async maybeSingle() { return result(); }, async single() { return result(); }
      };
      function result() {
        if (table === 'portfolio_admins') return { data: state.member ? { user_id: 'admin-id' } : null };
        if (operation === 'select') return { data: db ? clone(db) : null };
        if (state.conflict) return { data: null };
        state.published++; db = { content: clone(payload.content), version: (db?.version || 0) + 1 };
        return { data: { version: db.version, updated_at: '2026-12-21' } };
      }
      return chain;
    },
    storage: { from() { return { upload: async (path, body) => { state.uploads.push(path); state.uploadedBodies.push(body); return { error: state.failPreview && path.startsWith('images/') ? { message: 'Simulated preview failure' } : null }; }, remove: async paths => { state.removed.push(...paths); return { error: null }; }, list: async () => ({ data: [] }), getPublicUrl: path => ({ data: { publicUrl: 'https://example.supabase.co/storage/v1/object/public/portfolio-media/' + path } }) }; } }
  };
  window.supabase = { createClient: () => client };
  state.errors = [];
  const context = vm.createContext({ window, document, location, URL, console, AbortController, TextDecoder,
    setTimeout: fn => { callbacks.push(fn); return callbacks.length; }, clearTimeout: () => {},
    fetch: async url => ({ ok: true, json: async () => String(url).includes('/rest/') ? (options.remoteFailure ? (() => { throw new Error('offline'); })() : options.content ? [{ content: clone(options.content) }] : []) : clone(defaults) }),
    crypto: require('node:crypto').webcrypto,
    createImageBitmap: async () => ({ width: 4000, height: 2000, close() {} }),
    requestAnimationFrame: () => {}, performance: { now: () => 0 },
    IntersectionObserver: class { constructor(callback) { this.callback = callback; } observe() {} unobserve() {} },
    ResizeObserver: class { observe() {} }
  });
  context.console = { ...console, error: (...args) => state.errors.push(args.map(String).join(' ')) };
  function run(file) { vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file }); }
  run('assets/cms-public.js');
  const createElement = document.createElement.bind(document);
  document.createElement = function (tag) {
    if (tag === 'canvas') return { getContext: () => ({ drawImage() {} }), toBlob: callback => callback(new Blob(['test image'], { type: 'image/webp' })) };
    return createElement(tag);
  };
  return { window, document, context, state, run };
}
function click(document, text, selector = 'button') {
  const clean = value => value.replace(/[↗↑↓←→✓☰]/g,'').replace(/\s*\+\s*$/,'').trim();
  const element = [...document.querySelectorAll(selector)].find(el => clean(el.textContent) === clean(text) || (el.classList.contains('nav-button') && el.textContent.trim().endsWith(text)));
  assert.ok(element, 'Button exists: ' + text); element.click();
}
function input(env, selector, value) {
  const element = env.document.querySelector(selector); assert.ok(element, selector); element.value = value;
  element.dispatchEvent(new env.window.Event('input', { bubbles: true }));
}
(async () => {
  const env = create(fs.readFileSync('scripts/site-template.html', 'utf8'));
  check('Bundled content validates', () => env.window.KasvithaCMS.validate(defaults.content, defaults));
  check('Legacy gallery is empty', () => assert.equal(defaults.content.collections.artworks.length, 0));
  check('Original published copy upgrades while custom content stays intact', () => {
    const original = clone(defaults.content);
    delete original.fields['nav-skills'];
    original.fields.field34 = 'A practice shaped by two traditions';
    original.fields.field19 = 'My own introduction';
    original.collections.artworks = [];
    const upgraded = env.window.KasvithaCMS.validate(original, defaults);
    assert.equal(upgraded.fields.field34, 'About the artist');
    assert.equal(upgraded.fields.field19, 'My own introduction');
    assert.equal(upgraded.fields['nav-skills'], 'Skills');
    assert.equal(original.fields.field34, 'A practice shaped by two traditions');
    assert.equal(upgraded.collections.artworks.length, 0);
  });
  for (const value of ['javascript:alert(1)', 'data:text/html,test', '//evil.example/image', 'https://example.com/white space', 'file:///C:/test'])
    check('Reject unsafe URL ' + value.split(':')[0], () => assert.equal(env.window.KasvithaCMS.safeURL(value, true), false));
  check('Allow local and HTTPS image URLs', () => { assert.equal(env.window.KasvithaCMS.safeURL('/img/logo-sm.webp', true), true); assert.equal(env.window.KasvithaCMS.safeURL('https://example.com/art.webp', true), true); });
  check('Reject malformed artwork', () => {
    const content = clone(defaults.content); content.collections.artworks.push({ t: 'Study', c: 'oil', cat: 'Oil Painting', y: '2026', m: '', s: '', src: 'javascript:test', h: 400 });
    assert.throws(() => env.window.KasvithaCMS.validate(content, defaults), /Invalid media/);
  });
  await env.window.KasvithaCMS.load();
  check('Fallback preserves static collection entries', () => { assert.equal(env.document.querySelectorAll('#education .tl-item').length, 5); assert.equal(env.document.querySelectorAll('[data-cms-collection="stats"] [data-count]').length, 5); });
  const published = clone(defaults.content);
  published.settings.canonical = 'https://retired-site.example/';
  const heading = defaults.schema.fields.find(f => f.group === 'about' && f.label === 'Section heading');
  published.fields[heading.key] = '<img src=x onerror=alert(1)> A new chapter';
  published.collections.education = [];
  const publicEnv = create(fs.readFileSync('scripts/site-template.html', 'utf8'), { content: published });
  await publicEnv.window.KasvithaCMS.load();
  check('Retired CMS URL cannot overwrite deployed canonical or social URLs', () => {
    const url = 'https://kasvitha-artist.vercel.app/';
    assert.equal(publicEnv.document.querySelector('link[rel="canonical"]').getAttribute('href'), url);
    assert.equal(publicEnv.document.querySelector('meta[property="og:url"]').getAttribute('content'), url);
    assert.equal(publicEnv.document.querySelector('meta[name="twitter:url"]').getAttribute('content'), url);
    assert.equal(JSON.parse(publicEnv.document.querySelector('script[type="application/ld+json"]').textContent).url, url);
  });
  check('Google ownership tag and crawl discovery use the new deployment', () => {
    assert.equal(publicEnv.document.querySelector('meta[name="google-site-verification"]').getAttribute('content'), '8KL8g2GW9HXrTJ-vDr323bvlnKLycUfMriDChCBifl8');
    assert.ok(fs.readFileSync('robots.txt', 'utf8').includes('https://kasvitha-artist.vercel.app/sitemap.xml'));
    assert.ok(fs.readFileSync('sitemap.xml', 'utf8').includes('<loc>https://kasvitha-artist.vercel.app/</loc>'));
    const image = new URL(publicEnv.document.querySelector('meta[property="og:image"]').getAttribute('content'));
    assert.equal(image.origin, 'https://kasvitha-artist.vercel.app');
    assert.ok(fs.existsSync('.' + image.pathname));
  });
  check('Published text is inserted as text, without HTML execution', () => { const el = publicEnv.document.querySelector('[data-cms-text="' + heading.key + '"]'); assert.equal(el.textContent, published.fields[heading.key]); assert.equal(el.querySelector('img'), null); });
  check('Published collection deletions reach public site', () => assert.equal(publicEnv.document.querySelectorAll('#education .tl-item').length, 0));
  const olderPublication = clone(defaults.content);
  delete olderPublication.fields['home-summary'];
  delete olderPublication.fields['home-role'];
  olderPublication.fields.field36 = 'My saved artist introduction';
  olderPublication.fields.field40 = '';
  olderPublication.collections.artworks = [{t:'Saved painting',c:'oil',cat:'Oil Painting',y:'2026',m:'Oil',s:'',src:'https://example.com/painting.webp',h:400}];
  const upgradedPublication = env.window.KasvithaCMS.validate(olderPublication, defaults);
  check('Missing new editor fields receive defaults without replacing published content', () => {
    assert.equal(upgradedPublication.fields['home-summary'], defaults.content.fields['home-summary']);
    assert.equal(upgradedPublication.fields['home-role'], defaults.content.fields['home-role']);
    assert.equal(upgradedPublication.fields.field36, 'My saved artist introduction');
    assert.equal(upgradedPublication.fields.field40, '');
    assert.deepEqual(clone(upgradedPublication.collections.artworks), olderPublication.collections.artworks);
    assert.equal(olderPublication.fields['home-summary'], undefined);
  });
  const olderAdmin = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8'), {content:olderPublication});
  olderAdmin.run('kasvithaadmin/admin.js'); await tick(); await tick();
  check('Admin signs in with an older publication missing the Short Home introduction field', () => {
    assert.equal(olderAdmin.document.querySelector('#studio').hidden, false);
    assert.equal(olderAdmin.document.querySelector('#login-error').textContent, '');
    assert.equal(olderAdmin.state.published, 0);
  });
  const admin = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8'));
  admin.run('kasvithaadmin/admin.js'); await tick(); await tick();
  check('Authorised admin opens overview', () => { assert.equal(admin.document.querySelector('#studio').hidden, false); assert.match(admin.document.querySelector('#editor').textContent, /Welcome to your studio/); });
  click(admin.document, 'Artworks');
  check('Empty artwork state', () => assert.match(admin.document.querySelector('#editor').textContent, /Your collection starts here/));
  click(admin.document, 'Add artwork +');
  input(admin, '[data-field="t"]', 'New coastal study');
  const uploadInput = admin.document.querySelector('input[type="file"]');
  const originalFile = { name: 'coastal-study.jpg', type: 'image/jpeg', size: 1000 };
  Object.defineProperty(uploadInput, 'files', { configurable: true, value: [originalFile] });
  uploadInput.dispatchEvent(new admin.window.Event('change')); await tick(); await tick();
  check('Artwork upload stores original plus optimised WebP', () => { assert.equal(admin.state.uploads.length, 2); assert.match(admin.state.uploads[0], /^originals\/.+\.jpg$/); assert.match(admin.state.uploads[1], /^images\/.+\.webp$/); assert.equal(admin.document.querySelectorAll('.photo-tile').length, 1); });
  check('Original upload uses the unchanged source file object', () => assert.equal(admin.state.uploadedBodies[0], originalFile));
  click(admin.document, 'Done editing ✓');
  check('New artwork is listed', () => assert.match(admin.document.querySelector('.items-grid').textContent, /New coastal study/));
  click(admin.document, 'Publish changes ↗'); await tick(); await tick();
  check('First publish inserts content with new artwork', () => { assert.equal(admin.state.published, 1); assert.equal(admin.state.db().content.collections.artworks[0].t, 'New coastal study'); });
  check('Published artwork keeps original and preview URLs', () => { const artwork = admin.state.db().content.collections.artworks[0]; assert.match(artwork.originalSrc, /\/originals\/.+\.jpg$/); assert.match(artwork.src, /\/images\/.+\.webp$/); });
  const viewer = create(fs.readFileSync('scripts/site-template.html', 'utf8'), { content: admin.state.db().content });
  const publicInline = fs.readFileSync('assets/site.js', 'utf8');
  vm.runInContext(publicInline, viewer.context); await tick(); await tick();
  check('Public gallery uses the optimised preview', () => assert.match(viewer.document.querySelector('.art img').getAttribute('src'), /\/images\/.+\.webp$/));
  viewer.document.querySelector('.art').click();
  check('Lightbox requests the preserved original', () => assert.match(viewer.document.querySelector('#lbFig img').getAttribute('src'), /\/originals\/.+\.jpg$/));
  check('Lightbox provides an original-image link', () => assert.match(viewer.document.querySelector('#lbFig a').href, /\/originals\/.+\.jpg$/));
  viewer.document.querySelector('#lbFig img').dispatchEvent(new viewer.window.Event('error'));
  check('Original load failure falls back to preview with a clear message', () => { assert.match(viewer.document.querySelector('#lbFig img').getAttribute('src'), /\/images\/.+\.webp$/); assert.match(viewer.document.querySelector('#lbFig a').textContent, /Original unavailable/); });
  const legacyContent = clone(admin.state.db().content); delete legacyContent.collections.artworks[0].originalSrc; delete legacyContent.collections.artworks[0].images;
  const legacyViewer = create(fs.readFileSync('scripts/site-template.html', 'utf8'), { content: legacyContent }); vm.runInContext(publicInline, legacyViewer.context); await tick(); await tick(); legacyViewer.document.querySelector('.art').click();
  check('Older artworks without originals still open correctly', () => assert.match(legacyViewer.document.querySelector('#lbFig img').getAttribute('src'), /\/images\/.+\.webp$/));
  const invalidOriginal = clone(admin.state.db().content); invalidOriginal.collections.artworks[0].originalSrc = 'javascript:alert(1)';
  check('Reject unsafe original image URLs', () => assert.throws(() => admin.window.KasvithaCMS.validate(invalidOriginal, defaults), /Invalid original/));
  const categoryAdmin = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8'), { content: admin.state.db().content }); categoryAdmin.run('kasvithaadmin/admin.js'); await tick(); await tick(); click(categoryAdmin.document, 'Artworks'); click(categoryAdmin.document, 'Edit ↗');
  input(categoryAdmin, '[data-field="c"]', '__add_category__');
  check('Category dropdown opens the inline category form', () => assert.equal(categoryAdmin.document.querySelector('.category-editor').hidden, false));
  input(categoryAdmin, '.category-editor input', 'Oil Painting'); click(categoryAdmin.document, 'Add category');
  check('Duplicate category names are rejected', () => assert.match(categoryAdmin.document.querySelector('.category-editor [role="alert"]').textContent, /already exists/));
  input(categoryAdmin, '.category-editor input', 'Sculpture'); click(categoryAdmin.document, 'Add category');
  check('Custom category is selected with its display label', () => { assert.equal(categoryAdmin.document.querySelector('[data-field="c"]').value, 'sculpture'); assert.equal(categoryAdmin.document.querySelector('[data-field="cat"]').value, 'Sculpture'); });
  click(categoryAdmin.document, 'Publish changes ↗'); await tick(); await tick();
  check('Custom categories are persisted with the portfolio', () => { assert.equal(categoryAdmin.state.db().content.settings.artworkCategories[0].label, 'Sculpture'); assert.equal(categoryAdmin.state.db().content.collections.artworks[0].c, 'sculpture'); });
  click(categoryAdmin.document, 'Done editing ✓'); click(categoryAdmin.document, 'Edit ↗');
  check('Saved category remains in subsequent artwork editors', () => assert.ok(categoryAdmin.document.querySelector('[data-field="c"] option[value="sculpture"]')));
  const customViewer = create(fs.readFileSync('scripts/site-template.html', 'utf8'), { content: categoryAdmin.state.db().content }); vm.runInContext(publicInline, customViewer.context); await tick(); await tick();
  check('Published category appears as a public gallery filter', () => assert.equal(customViewer.document.querySelector('[data-gfilter="sculpture"]').textContent, 'Sculpture'));
  customViewer.document.querySelector('[data-gfilter="oil"]').click();
  check('Existing category filter hides custom-category artwork', () => assert.equal(customViewer.document.querySelector('.art').style.display, 'none'));
  customViewer.document.querySelector('[data-gfilter="sculpture"]').click();
  check('New category filter shows its artwork', () => assert.notEqual(customViewer.document.querySelector('.art').style.display, 'none'));
  const badCategories = clone(categoryAdmin.state.db().content); badCategories.settings.artworkCategories.push({id:'sculpture',label:'Duplicate ID'});
  check('Duplicate category IDs cannot be published', () => assert.throws(() => categoryAdmin.window.KasvithaCMS.validate(badCategories, defaults), /unique names/));
  const batch = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8')); batch.run('kasvithaadmin/admin.js'); await tick(); await tick(); click(batch.document, 'Artworks');
  click(batch.document, 'Add artwork +'); input(batch, '[data-field="t"]', 'Oil painting - ten angles');
  const batchPicker = batch.document.querySelector('input[multiple]');
  const batchFiles = [{name:'First_art.jpg',type:'image/jpeg',size:1500},{name:'Second-art.png',type:'image/png',size:2500},{name:'Not-an-image.svg',type:'image/svg+xml',size:100}];
  Object.defineProperty(batchPicker, 'files', { configurable:true, value:batchFiles }); batchPicker.dispatchEvent(new batch.window.Event('change'));
  check('Publishing is disabled during a batch upload', () => assert.equal(batch.document.querySelector('#publish').disabled, true));
  for(let i=0;i<10;i++) await tick();
  check('Several photos stay inside one painting form', () => { assert.equal(batch.document.querySelectorAll('.photo-tile').length, 2); assert.match(batch.document.querySelector('.upload-results').textContent, /Not-an-image.svg/); assert.match(batch.document.querySelector('.artwork-photos [role="status"]').textContent, /2 of 3 photos added/); });
  click(batch.document, 'Publish changes ↗'); await tick(); await tick();
  check('All angles share one artwork and preserve their originals', () => { const works=batch.state.db().content.collections.artworks; assert.equal(works.length,1); assert.equal(works[0].t,'Oil painting - ten angles'); assert.equal(works[0].images.length,2); assert.match(works[0].images[0].originalSrc,/\.jpg$/); assert.match(works[0].images[1].originalSrc,/\.png$/); assert.equal(batch.state.uploadedBodies[0],batchFiles[0]); assert.equal(batch.state.uploadedBodies[2],batchFiles[1]); });
  batch.state.failPreview=true;
  Object.defineProperty(batchPicker,'files',{configurable:true,value:[{name:'retry.jpg',type:'image/jpeg',size:3000}]}); batchPicker.dispatchEvent(new batch.window.Event('change')); for(let i=0;i<8;i++) await tick();
  check('Preview failure cleans up its unpublished original', () => { assert.equal(batch.state.removed.length,1); assert.match(batch.state.removed[0],/^originals\//); assert.equal(batch.document.querySelectorAll('.photo-tile').length,2); });
  batch.state.failPreview=false;
  Object.defineProperty(batchPicker,'files',{configurable:true,value:[{name:'too-large.jpg',type:'image/jpeg',size:11*1048576}]}); const beforeUploads=batch.state.uploads.length; batchPicker.dispatchEvent(new batch.window.Event('change')); for(let i=0;i<4;i++) await tick();
  check('Oversized originals are rejected without recompression or upload', () => { assert.equal(batch.state.uploads.length,beforeUploads); assert.match(batch.document.querySelector('.upload-results').textContent,/10 MB/); });
  Object.defineProperty(batchPicker,'files',{configurable:true,value:Array.from({length:21},()=>batchFiles[0])}); batchPicker.dispatchEvent(new batch.window.Event('change')); await tick();
  check('Per-painting photo limit is enforced before uploads begin', () => { assert.equal(batch.state.uploads.length,beforeUploads); assert.match(batch.document.querySelector('#notice').textContent,/up to 20/); });
  Object.defineProperty(batchPicker,'files',{configurable:true,value:Array.from({length:8},(_,index)=>({name:'angle-'+(index+3)+'.jpg',type:'image/jpeg',size:1000}))}); batchPicker.dispatchEvent(new batch.window.Event('change')); for(let i=0;i<30;i++) await tick();
  check('Ten photos can be added to the same painting', () => assert.equal(batch.document.querySelectorAll('.photo-tile').length,10));
  click(batch.document,'Set as cover');
  click(batch.document,'Publish changes ↗'); await tick(); await tick();
  check('Choosing a cover updates the gallery and original together', () => { const artwork=batch.state.db().content.collections.artworks[0]; assert.equal(artwork.images.length,10); assert.equal(artwork.src,artwork.images[0].src); assert.equal(artwork.originalSrc,artwork.images[0].originalSrc); assert.equal(artwork.originalName,'Second-art.png'); });
  const anglesViewer=create(fs.readFileSync('scripts/site-template.html','utf8'),{content:batch.state.db().content}); vm.runInContext(publicInline,anglesViewer.context); await tick(); await tick();
  check('Gallery shows a single card for a painting with ten photos',()=>assert.equal(anglesViewer.document.querySelectorAll('.art').length,1));
  anglesViewer.document.querySelector('.art').click();
  check('Painting viewer shows all angle thumbnails',()=>{assert.equal(anglesViewer.document.querySelectorAll('.lb-photos button').length,10);assert.match(anglesViewer.document.querySelector('.lb-main-image').src,/\.png$/);});
  const anglePhotos=batch.state.db().content.collections.artworks[0].images;
  anglesViewer.document.querySelector('[aria-label="View photo 2"]').click();
  check('Clicking an angle loads that photo original',()=>assert.equal(anglesViewer.document.querySelector('.lb-main-image').src,anglePhotos[1].originalSrc));
  anglesViewer.document.querySelector('#lbNext').click();
  check('Viewer arrows browse angles of the same painting',()=>{assert.equal(anglesViewer.document.querySelector('.lb-main-image').src,anglePhotos[2].originalSrc);assert.match(anglesViewer.document.querySelector('figcaption').textContent,/Photo 3 of 10/);});
  batch.document.querySelector('.photo-tile .danger').click();batch.document.querySelector('#confirm-dialog').close('confirm');await tick();
  click(batch.document,'Publish changes ↗');await tick();await tick();
  check('Removing the cover selects the next remaining photo',()=>{const artwork=batch.state.db().content.collections.artworks[0];assert.equal(artwork.images.length,9);assert.equal(artwork.src,artwork.images[0].src);assert.notEqual(artwork.originalName,'Second-art.png');});
  const invalidPhoto=clone(batch.state.db().content); invalidPhoto.collections.artworks[0].images[1].originalSrc='javascript:alert(1)';
  check('Invalid angle URLs cannot be published',()=>assert.throws(()=>batch.window.KasvithaCMS.validate(invalidPhoto,defaults),/Invalid artwork photo/));
  click(batch.document,'Done editing ✓');
  check('Painting list indicates photo count without separate artwork entries',()=>{assert.equal(batch.document.querySelectorAll('.art-card').length,1);assert.match(batch.document.querySelector('.art-card small').textContent,/9 photos/);});
  click(admin.document, 'About'); input(admin, '[data-field="' + heading.key + '"]', 'Edited artist biography');
  click(admin.document, 'Publish changes ↗'); await tick(); await tick();
  check('Subsequent publish saves edits', () => { assert.equal(admin.state.published, 2); assert.equal(admin.state.db().content.fields[heading.key], 'Edited artist biography'); });
  click(admin.document, 'Education');
  const oldFirst = admin.state.db().content.collections.education[0];
  admin.document.querySelector('[aria-label="Move item down"]').click();
  click(admin.document, 'Publish changes ↗'); await tick(); await tick();
  check('Reordering a static collection is published', () => assert.deepEqual(admin.state.db().content.collections.education[1], oldFirst));
  click(admin.document, 'Add item +');
  input(admin, '[data-field="f1"]', 'New artist residency'); click(admin.document, 'Done editing ✓');
  check('Static collection accepts new entries', () => assert.match(admin.document.querySelector('[data-collection="education"]').textContent, /New artist residency/));
  const deleteButtons = admin.document.querySelectorAll('[data-collection="education"] .danger'); deleteButtons[deleteButtons.length - 1].click();
  admin.document.querySelector('#confirm-dialog').close('confirm'); await tick();
  check('Deleting a collection entry removes it from draft', () => assert.doesNotMatch(admin.document.querySelector('[data-collection="education"]').textContent, /New artist residency/));
  click(admin.document, 'About');
  admin.state.conflict = true; input(admin, '[data-field="' + heading.key + '"]', 'Conflicting edit');
  click(admin.document, 'Publish changes ↗'); await tick(); await tick();
  check('Concurrent publish is reported without overwriting', () => { assert.equal(admin.state.published, 3); assert.match(admin.document.querySelector('#notice').textContent, /newer version/); });
  admin.state.conflict = false;
  for (const key of ['Home & highlights', 'Education', 'Skills', 'Awards', 'Exhibitions', 'Research', 'Experience', 'Contact', 'Branding & CV', 'Navigation', 'Footer', 'SEO & settings', 'Media library', 'Account']) { click(admin.document, key); await tick(); check('Open section ' + key, () => assert.ok(admin.document.querySelector('#editor').children.length)); }
  check('Account shows the current login email read-only',()=>{assert.equal(admin.document.querySelector('#current-email').value,'admin@example.com');assert.ok(admin.document.querySelector('#current-email').hasAttribute('readonly'));});
  const submitEmail=()=>admin.document.querySelector('#change-email-form').dispatchEvent(new admin.window.Event('submit',{bubbles:true,cancelable:true}));
  input(admin,'#new-email','next@gmail.com');input(admin,'#confirm-email','different@gmail.com');submitEmail();await tick();
  check('Mismatched new emails are rejected before requesting a change',()=>{assert.equal(admin.state.authRequests.length,0);assert.match(admin.document.querySelector('#email-change-status').textContent,/do not match/);});
  input(admin,'#new-email','admin@example.com');input(admin,'#confirm-email','admin@example.com');submitEmail();await tick();
  check('Current email cannot be resubmitted as a new email',()=>{assert.equal(admin.state.authRequests.length,0);assert.match(admin.document.querySelector('#email-change-status').textContent,/different from/);});
  input(admin,'#new-email','next@gmail.com');input(admin,'#confirm-email','next@gmail.com');submitEmail();await tick();await tick();
  check('Email changes use Supabase updateUser with the admin return URL',()=>{assert.equal(admin.state.authRequests[0].attributes.email,'next@gmail.com');assert.equal(admin.state.authRequests[0].options.emailRedirectTo,'http://localhost:4174/kasvithaadmin/');});
  check('Pending verification keeps the current login and admin UUID',()=>{assert.equal(admin.document.querySelector('#current-email').value,'admin@example.com');assert.equal(admin.state.authUser.id,'admin-id');assert.match(admin.document.querySelector('#email-change-status').textContent,/Check the current and new inboxes/);});
  check('Changing login email does not publish portfolio content',()=>assert.equal(admin.state.published,3));
  admin.state.authUser={id:'admin-id',email:'next@gmail.com'};click(admin.document,'Check verification status');await tick();await tick();
  check('Verification check refreshes account email after confirmation',()=>{assert.equal(admin.document.querySelector('#current-email').value,'next@gmail.com');assert.equal(admin.document.querySelector('#account').textContent,'next@gmail.com');assert.match(admin.document.querySelector('#email-change-status').textContent,/No email change is pending/);});
  admin.state.authError='Email delivery temporarily unavailable';input(admin,'#new-email','another@gmail.com');input(admin,'#confirm-email','another@gmail.com');submitEmail();await tick();await tick();
  check('Email-change failures remain visible and allow retry',()=>{assert.match(admin.document.querySelector('#email-change-status').textContent,/Email delivery temporarily unavailable/);assert.equal(admin.document.querySelector('#change-email-form button[type="submit"]').disabled,false);});
  const denied = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8'), { member: false }); denied.run('kasvithaadmin/admin.js'); await tick(); await tick();
  check('Unlisted account cannot open admin workspace', () => { assert.equal(denied.document.querySelector('#studio').hidden, true); assert.match(denied.document.querySelector('#login-error').textContent, /no admin access/); });
  const failedLogin = create(fs.readFileSync('kasvithaadmin/index.html', 'utf8'), {noSession:true, member:false});
  failedLogin.run('kasvithaadmin/admin.js'); await tick(); await tick();
  failedLogin.document.querySelector('#login-form').dispatchEvent(new failedLogin.window.Event('submit', {cancelable:true})); await tick(); await tick();
  check('Failed sign-in preserves the actual admin-access error after SIGNED_OUT', () => {
    assert.match(failedLogin.document.querySelector('#login-error').textContent, /no admin access/);
    assert.equal(failedLogin.document.querySelector('#studio').hidden, true);
    assert.equal(failedLogin.document.querySelector('#login-button').disabled, false);
  });
  failedLogin.state.member=true;
  failedLogin.document.querySelector('#login-form').dispatchEvent(new failedLogin.window.Event('submit', {cancelable:true})); await tick(); await tick();
  check('Corrected access can sign in again after a failed attempt', () => {
    assert.equal(failedLogin.document.querySelector('#studio').hidden, false);
    assert.equal(failedLogin.document.querySelector('#login-error').textContent, '');
  });
  const pageContent = clone(defaults.content);
  pageContent.collections.artworks = Array.from({length: 8}, (_, i) => ({ t: 'Painting '+i, c:'oil', cat:'Oil Painting', y:'2026', m:'Oil', s:'', src:'img/logo-lg.webp', h:400 }));
  const pageFiles = ['index.html', 'gallery/index.html', 'about/index.html', 'education-experience/index.html', 'awards-exhibitions/index.html', 'research/index.html', 'contact/index.html'];
  const canonicals = new Set();
  for (const file of pageFiles) {
    const page = create(fs.readFileSync(file, 'utf8'), {content: pageContent});
    page.run('assets/site.js'); await tick(); await tick();
    check('Page initialises with correct metadata and working local assets: '+file, () => {
      assert.deepEqual(page.state.errors, []);
      assert.equal(page.document.querySelectorAll('h1').length, 1);
      const canonical = page.document.querySelector('link[rel="canonical"]').getAttribute('href');
      assert.equal(canonicals.has(canonical), false); canonicals.add(canonical);
      assert.equal(JSON.parse(page.document.querySelector('script[type="application/ld+json"]').textContent).url, canonical);
      assert.ok(page.document.querySelector('.brand img').getAttribute('src').startsWith('/img/'));
      assert.equal(page.document.querySelectorAll('#menu a[aria-current="page"]').length, 1);
    });
    if (file === 'index.html') check('Home stays concise with six featured paintings and three awards', () => {
      assert.equal(page.document.querySelectorAll('.art').length, 6);
      assert.equal(page.document.querySelectorAll('#awardGrid article').length, 3);
      assert.equal(page.document.querySelector('#education'), null);
      assert.ok(page.document.querySelector('#contact #cform'));
      assert.ok(page.document.querySelector('#contact [data-cms-href="field123"]'));
      assert.ok(page.document.querySelector('#about-preview .home-about-copy'));
      assert.ok(page.document.querySelector('#about-preview .home-about-image img'));
      assert.equal(page.document.querySelector('#about-preview .section-actions a').getAttribute('href'), '/about/');
      assert.equal(page.document.querySelector('[data-cms-href="field128"]').getAttribute('href'), 'https://wa.me/94752424419');
    });
    if (file === 'gallery/index.html') check('Gallery retains all paintings and uses root-relative local images', () => {
      assert.equal(page.document.querySelectorAll('.art').length, 8);
      assert.equal(page.document.querySelector('.art img').getAttribute('src'), '/img/logo-lg.webp');
      page.document.querySelector('.art').click();
      assert.equal(page.document.querySelector('#lbFig img').getAttribute('src'), '/img/logo-lg.webp');
    });
    if (file === 'contact/index.html') check('Dedicated contact page validates empty submissions', () => {
      page.document.querySelector('#cform').dispatchEvent(new page.window.Event('submit', {cancelable:true}));
      assert.equal(page.document.querySelector('#fname').getAttribute('aria-invalid'), 'true');
    });
    if (file === 'about/index.html') check('About keeps biography and links to the separate qualifications page', () => {
      assert.ok(page.document.querySelector('#about .about-main'));
      for (const id of ['education', 'experience', 'skills']) assert.equal(page.document.getElementById(id), null);
      assert.equal(page.document.querySelector('#about .section-actions a').getAttribute('href'), '/education-experience/');
    });
    if (file === 'education-experience/index.html') check('Education and experience page contains all three full collections', () => {
      assert.equal(page.document.querySelectorAll('#experience .tl-item').length, 5);
      assert.equal(page.document.querySelectorAll('#education .tl-item').length, 5);
      assert.equal(page.document.querySelectorAll('#skills article').length, 8);
      assert.match(page.document.title, /^Education & Experience/);
    });
  }
  for (const file of ['index.html', 'about/index.html']) {
    const legacy = create(fs.readFileSync(file, 'utf8'));
    legacy.context.location.hash = '#education';
    let redirect;
    legacy.window.location.replace = value => { redirect = value; };
    legacy.run('assets/site.js'); await tick();
    check('Old education anchor redirects to the moved section: '+file, () => assert.equal(redirect, '/education-experience/#education'));
  }
  const inline = [...fs.readFileSync('scripts/site-template.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).join('\n');
  new vm.Script(inline);
  check('Public inline script compiles', () => {});
  console.log('\n' + passed + ' checks passed. Supabase responses were mocked; no live database was changed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
