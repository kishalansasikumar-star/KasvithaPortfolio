"""Build the static portfolio pages. Run: python scripts/build-site.py"""
from pathlib import Path
import re
import json
import html

ROOT = Path(__file__).resolve().parent.parent
source = (ROOT / 'scripts/site-template.html').read_text(encoding='utf-8')
sections = {m[1]: m[0] for m in re.finditer(
    r'<!-- ============ ([A-Z]+) ============ -->[\s\S]*?</section>', source)}
css = re.search(r'<style>([\s\S]*?)</style>', source)[1]
css += '''
.page-content{padding-top:110px;min-height:65vh}
.page-content>.section:first-child{padding-top:24px}
.section-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:20px}
body[data-page="home"] #gallery .empty{padding:16px 0}
body[data-page="home"] #gallery .gal-tools,
body[data-page="home"] #galleryPagination{display:none!important}
.page-heading{margin-bottom:20px}
.education-intro{padding-top:24px;padding-bottom:12px}
#about-preview{isolation:isolate;overflow:hidden;padding-block:clamp(56px,7vw,104px);background:#050505}
#about-preview::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 82% 52%,rgba(212,175,55,.075),transparent 49%);pointer-events:none}
.home-about-curve{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.home-about-curve path{fill:none;stroke:#d4af37;stroke-width:1.1;opacity:.23;vector-effect:non-scaling-stroke}
.home-about-grid{display:grid;grid-template-columns:1.3fr .8fr;gap:clamp(40px,6vw,94px);align-items:center}
.home-about-copy{position:relative;z-index:1}
.home-about-copy .eyebrow{font-size:.68rem;letter-spacing:.3em;margin-bottom:22px}
.home-about-copy .sec-title{font-size:clamp(2.4rem,4.6vw,4rem);font-weight:500;letter-spacing:-.025em;line-height:1.14}
.home-about-copy .sec-head{margin-bottom:30px}
.home-about-copy .rule{width:74px;height:1px;margin-top:26px;background:var(--gold)}
.home-about-copy .sec-lede{max-width:56ch;margin-top:0;font-size:clamp(.96rem,1.25vw,1.08rem);line-height:1.95;color:#b7bac2}
.home-about-copy .section-actions{justify-content:flex-start;margin-top:32px}
.home-about-copy .btn{border-color:rgba(212,175,55,.65);padding:14px 24px;gap:18px;letter-spacing:.15em;transition:background .3s,color .3s,border-color .3s,transform .3s}
.home-about-copy .btn::before{background:rgba(212,175,55,.10)}
.home-about-copy .btn:hover{color:#f1d78c;border-color:var(--gold);transform:translateY(-1px);box-shadow:0 0 24px rgba(212,175,55,.06)}
.home-about-copy .btn svg{position:relative;z-index:1;color:var(--gold)}
.home-about-image{position:relative;z-index:1;margin:0;justify-self:end;width:100%;max-width:380px;border:1px solid rgba(212,175,55,.8);border-radius:18px;overflow:hidden;background:linear-gradient(150deg,#25241c,#0b0e12);box-shadow:0 20px 65px rgba(0,0,0,.4),0 0 40px rgba(212,175,55,.045)}
.home-about-image img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain}
@media(max-width:768px){
 #about-preview{padding-block:48px}
 .home-about-grid{grid-template-columns:1fr;gap:36px}
 .home-about-copy{order:0}
 .home-about-copy .sec-head{margin-bottom:22px}
 .home-about-copy .sec-title{font-size:clamp(2.25rem,8vw,3.2rem)}
 .home-about-copy .section-actions{margin-top:24px}
 .home-about-image{order:1;justify-self:center;max-width:340px}
 .home-about-curve{opacity:.55}
}
@media(min-width:1025px){
  body[data-page="home"] .hero{min-height:calc(100svh - 144px);padding:110px 0 48px}
  body[data-page="home"] .hero .portrait-wrap{width:100%;max-width:min(100%,calc(100svh - 230px));justify-self:end}
}
@media(max-width:768px){.page-content{padding-top:92px}}
'''
(ROOT / 'assets/site.css').write_text(css, encoding='utf-8')
script = re.search(r'<script>\s*([\s\S]*?)</script>\s*</body>', source)[1]
script = script.replace('  var cms = await', '''  var legacyPages = { '#about':'/about/', '#education':'/education-experience/#education', '#skills':'/education-experience/#skills',
    '#experience':'/education-experience/#experience', '#awards':'/awards-exhibitions/', '#exhibitions':'/awards-exhibitions/#exhibitions',
    '#research':'/research/', '#contact':'/contact/' };
  if((document.body.dataset.page === 'home' || (document.body.dataset.page === 'about' && ['#education','#skills','#experience'].includes(location.hash))) && legacyPages[location.hash]) {
    window.location.replace(legacyPages[location.hash]); return;
  }
  var cms = await''')
script = script.replace('  var cms = await', '''  function assetURL(value){
    return /^(?:[a-z][a-z0-9+.-]*:|\\/|#)/i.test(value) ? value : '/' + value;
  }
  var cms = await''')
script = script.replace('esc(a.src)', 'esc(assetURL(a.src))')
script = script.replace('var fullSource = photo.originalSrc || photo.src;', 'var fullSource = assetURL(photo.originalSrc || photo.src);')
script = script.replace('originalLink.href = photo.originalSrc', 'originalLink.href = assetURL(photo.originalSrc)')
script = script.replace('fullImage.src = photo.src', 'fullImage.src = assetURL(photo.src)')
script = script.replace('thumbnail.src=item.src', 'thumbnail.src=assetURL(item.src)')

def wrap(start, end, condition):
    global script
    a = script.index(start)
    b = script.index(end, a)
    script = script[:a] + 'if (' + condition + ') {\n' + script[a:b] + '\n}\n' + script[b:]

wrap('  /* ---------- Render skills', '  /* ---------- Render awards', '$("#skillGrid")')
wrap('  /* ---------- Render awards', '  /* ---------- Render exhibitions', '$("#awardGrid")')
wrap('  /* ---------- Render exhibitions', '  /* ---------- Render gallery', '$("#exList")')
wrap('  /* ---------- Render gallery', '  /* ---------- Reveal + counters', '$("#masonry")')
wrap('  /* ---------- Typing effect', '  /* ---------- Particles', '$("#typed")')
script = script.replace('if(!reduce){\n    var pc', 'if(!reduce && $("#particles")){\n    var pc')
script = script.replace('    wrap.addEventListener(', '    if(wrap) wrap.addEventListener(')
script = script.replace('  form.addEventListener("submit"', '  if(form) form.addEventListener("submit"')
script = script.replace('    ART = cms.collections.artworks;', '''    ART = cms.collections.artworks;
    if(document.body.dataset.page === 'home') {
      ART = ART.slice(0, 6);
      AWARDS = AWARDS.slice(0, 3);
    }''')
script = script.replace('links.forEach(function(l){ l.classList.toggle("active", l.getAttribute("href")==="#"+cur); });',
    'links.forEach(function(l){ l.classList.toggle("active", l.dataset.pageKey===document.body.dataset.page); });')
(ROOT / 'assets/site.js').write_text(script, encoding='utf-8')

base = re.sub(r'<style>[\s\S]*?</style>', '<link rel="stylesheet" href="/assets/site.css" />', source, count=1)
base = re.sub(r'<script>\s*[\s\S]*?</script>\s*</body>', '<script src="/assets/site.js"></script>\n</body>', base, count=1)

pages = {
    'home': ('', 'Artist and Painter', 'Explore paintings by Somasekaram Kasvitha, a Sri Lankan artist and art educator. View artworks, career highlights and contact details.'),
    'gallery': ('gallery/', 'Gallery', 'Explore paintings and drawings by Somasekaram Kasvitha. Browse artwork categories and view paintings in detail.'),
    'about': ('about/', 'About the Artist', 'Learn about Somasekaram Kasvitha, a Sri Lankan painter and art educator, her art practice, personal story and artistic interests.'),
    'education': ('education-experience/', 'Education & Experience', 'Explore the teaching experience, fine art education, training and skills of Somasekaram Kasvitha, a Sri Lankan painter and art educator.'),
    'awards': ('awards-exhibitions/', 'Awards and Exhibitions', 'Explore awards, scholarships, exhibitions and art workshops by Somasekaram Kasvitha in Sri Lanka, India and Nepal.'),
    'research': ('research/', 'Art Research', 'Read about research by Somasekaram Kasvitha on Sri Lankan traditional painting and the development of pottery and its designs.'),
    'contact': ('contact/', 'Contact', 'Contact Somasekaram Kasvitha about painting commissions, exhibitions, art teaching and collaborations.'),
}
paths = {k: '/' + v[0] for k, v in pages.items()}
labels = {'home': ('Home', 'field7'), 'gallery': ('Gallery', 'field11'), 'about': ('About', 'field8'),
          'education': ('Education & Experience', 'nav-education-experience'), 'awards': ('Awards & Exhibitions', 'nav-awards-exhibitions'), 'research': ('Research', 'field13'), 'contact': ('Contact', 'field15')}
nav_order = ['home', 'gallery', 'about', 'awards', 'education', 'research', 'contact']
nav = '\n'.join('<li><a href="'+paths[k]+'" data-page-key="'+k+'" data-cms-text="'+labels[k][1]+'">'+html.escape(labels[k][0])+'</a></li>' for k in nav_order)

def action(path, text):
    return '<div class="section-actions"><a class="btn" href="'+path+'"><span>'+text+'</span></a></div>'

about_preview = '''<section class="section" id="about-preview">
<svg class="home-about-curve" viewBox="0 0 1440 620" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M480 620 C820 620 715 175 1110 160 S1370 185 1500 40"/></svg>
<div class="shell home-about-grid">
<div class="home-about-copy">
<div class="sec-head reveal"><p class="eyebrow" data-cms-text="field33">About</p>
<h2 class="sec-title" data-cms-text="field34">About the artist</h2><div class="rule"></div></div>
<p class="sec-lede reveal" data-cms-text="field36">I work mainly in painting and drawing, exploring traditional South Asian art through contemporary painting. My practice draws on my training, research and experience of exhibiting across Sri Lanka, India and Nepal.</p>
<div class="section-actions"><a class="btn" href="/about/"><span>Read more</span><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></a></div></div>
<figure class="home-about-image reveal"><img src="/img/logo-lg.webp" alt="Portrait of Somasekaram Kasvitha" width="800" height="800" loading="lazy" decoding="async" data-cms-src="field24" data-cms-alt="field25"></figure>
</div></section>'''
about_page = re.sub(r'</div>\s*</section>$', action('/education-experience/', 'View education &amp; experience') + '</div></section>', sections['ABOUT'])
education_intro = '<header class="shell education-intro"><p class="eyebrow">Education &amp; Experience</p><h1 class="sec-title">Education and experience</h1><p class="sec-lede">Teaching, community work, qualifications and practical skills.</p></header>'
contact_preview = '''<section class="section" id="contact-preview"><div class="shell">
<div class="sec-head reveal"><h2 class="sec-title" data-cms-text="field114">Get in touch</h2>
<p class="sec-lede" data-cms-text="field115">Contact me about painting commissions, exhibitions, teaching opportunities or collaborations.</p></div>
<div class="section-actions"><a class="btn btn-gold" href="/contact/"><span>Contact me</span></a>
<a class="btn" href="mailto:kasvitha1994@gmail.com" data-cms-href="field123"><span>Email</span></a>
<a class="btn" href="https://wa.me/94752424419" data-cms-href="field128"><span>WhatsApp</span></a>
</div></div></section>'''
gallery_preview = re.sub(r'</div>\s*</section>$', action('/gallery/', 'View all artworks') + '</div></section>', sections['GALLERY'])
awards_preview = re.sub(r'</div>\s*</section>$', action('/awards-exhibitions/', 'View awards and exhibitions') + '</div></section>', sections['AWARDS'])
contents = {
    'home': sections['HERO'] + sections['STATS'] + gallery_preview + about_preview + awards_preview + sections['CONTACT'],
    'gallery': sections['GALLERY'],
    'about': about_page,
    'education': education_intro + sections['EXPERIENCE'] + sections['EDUCATION'] + sections['SKILLS'],
    'awards': sections['AWARDS'] + sections['EXHIBITIONS'],
    'research': sections['RESEARCH'],
    'contact': sections['CONTACT'],
}
# Every section retains a shareable anchor on its own page.
targets = {'home': '/', 'gallery': '/gallery/', 'about': '/about/', 'awards': '/awards-exhibitions/',
           'exhibitions': '/awards-exhibitions/#exhibitions', 'research': '/research/',
           'experience': '/education-experience/#experience', 'education': '/education-experience/#education', 'skills': '/education-experience/#skills', 'contact': '/contact/'}
for key, (folder, label, description) in pages.items():
    page = base
    title = 'Somasekaram Kasvitha - Artist & Painter' if key == 'home' else label + ' | Somasekaram Kasvitha'
    url = 'https://kasvitha-artist.vercel.app/' + folder
    page = re.sub(r'<title>.*?</title>', '<title>'+html.escape(title)+'</title>', page, count=1)
    page = page.replace('property="og:type" content="profile"', 'property="og:type" content="'+('profile' if key=='about' else 'website')+'"')
    for tag in ['name="description"', 'property="og:description"', 'name="twitter:description"']:
        page = re.sub('(<meta '+tag+' content=")[^"]*', lambda m: m[1]+html.escape(description, quote=True), page)
    for tag in ['property="og:title"', 'name="twitter:title"']:
        page = re.sub('(<meta '+tag+' content=")[^"]*', lambda m: m[1]+html.escape(title, quote=True), page)
    page = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m[1]+url, page)
    for tag in ['property="og:url"', 'name="twitter:url"']:
        page = re.sub('(<meta '+tag+' content=")[^"]*', lambda m: m[1]+url, page)
    structured = {'@context':'https://schema.org', '@type': 'ProfilePage' if key=='about' else ('CollectionPage' if key in ['gallery','awards','research'] else 'WebPage'),
                  'url':url, 'name':title, 'description':description,
                  'mainEntity':{'@type':'Person','@id':'https://kasvitha-artist.vercel.app/#artist','name':'Somasekaram Kasvitha','url':'https://kasvitha-artist.vercel.app/','jobTitle':'Artist and Painter'}}
    page = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>', lambda m: '<script type="application/ld+json">'+json.dumps(structured)+'</script>', page, count=1)
    page = re.sub(r'(<body\b)([^>]*>)', lambda m: m[1]+' data-page="'+key+'"'+m[2], page, count=1)
    page = re.sub(r'(<ul class="menu" id="menu">)[\s\S]*?(</ul>)', lambda m:m[1]+nav+m[2], page)
    page = re.sub(r'<main id="main">[\s\S]*?</main>', lambda m:'<main id="main"'+(' class="page-content"' if key!='home' else '')+'>'+contents[key]+'</main>', page)
    for anchor, target in targets.items():
        page = page.replace('href="#'+anchor+'"', 'href="'+target+'"')
    # Root-relative media URLs work from every nested page.
    page = re.sub(r'(src|href)="(img/|Logo\.png|Somasekaram-Kasvitha-CV\.pdf|site\.webmanifest)',r'\1="/\2',page)
    for page_key, path in paths.items():
        if key == page_key:
            page = page.replace('data-page-key="'+page_key+'"', 'data-page-key="'+page_key+'" aria-current="page"')
    # Detail pages have one H1; secondary sections retain their H2 headings.
    if key not in ['home', 'education']:
        page = re.sub(r'<h2 class="sec-title"([^>]*)>(.*?)</h2>', r'<h1 class="sec-title"\1>\2</h1>', page, count=1)
    destination = ROOT / folder
    destination.mkdir(parents=True, exist_ok=True)
    (destination / 'index.html').write_text(page, encoding='utf-8')

sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for folder, _, _ in pages.values():
    sitemap += '  <url><loc>https://kasvitha-artist.vercel.app/'+folder+'</loc></url>\n'
(ROOT / 'sitemap.xml').write_text(sitemap+'</urlset>\n', encoding='utf-8')
print('Built 7 pages with shared CSS and JavaScript.')
