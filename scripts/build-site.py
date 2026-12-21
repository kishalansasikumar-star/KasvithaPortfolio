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
.page-content>.section:first-child{padding-top:32px}
.section-actions{margin-top:28px}
body[data-page="home"] #gallery .gal-tools,
body[data-page="home"] #galleryPagination{display:none!important}
.page-heading{margin-bottom:20px}
@media(max-width:768px){.page-content{padding-top:92px}}
'''
(ROOT / 'assets/site.css').write_text(css, encoding='utf-8')
script = re.search(r'<script>\s*([\s\S]*?)</script>\s*</body>', source)[1]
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
    'about': ('about/', 'About the Artist', 'Learn about Somasekaram Kasvitha, a Sri Lankan painter and art educator, including her art practice, teaching, education and skills.'),
    'awards': ('awards-exhibitions/', 'Awards and Exhibitions', 'Explore awards, scholarships, exhibitions and art workshops by Somasekaram Kasvitha in Sri Lanka, India and Nepal.'),
    'research': ('research/', 'Art Research', 'Read about research by Somasekaram Kasvitha on Sri Lankan traditional painting and the development of pottery and its designs.'),
    'contact': ('contact/', 'Contact', 'Contact Somasekaram Kasvitha about painting commissions, exhibitions, art teaching and collaborations.'),
}
paths = {k: '/' + v[0] for k, v in pages.items()}
labels = {'home': ('Home', 'field7'), 'gallery': ('Gallery', 'field11'), 'about': ('About', 'field8'),
          'awards': ('Awards & Exhibitions', 'nav-awards-exhibitions'), 'research': ('Research', 'field13'), 'contact': ('Contact', 'field15')}
nav = '\n'.join('<li><a href="'+paths[k]+'" data-page-key="'+k+'" data-cms-text="'+labels[k][1]+'">'+html.escape(labels[k][0])+'</a></li>' for k in pages)

def action(path, text):
    return '<div class="section-actions"><a class="btn" href="'+path+'">'+text+'</a></div>'

about_preview = '''<section class="section" id="about-preview"><div class="shell">
<div class="sec-head reveal"><p class="eyebrow">About</p><h2 class="sec-title" data-cms-text="field34">About the artist</h2></div>
<p class="sec-lede reveal" data-cms-text="field36">I work mainly in painting and drawing, exploring traditional South Asian art through contemporary painting.</p>
''' + action('/about/', 'About the artist') + '</div></section>'
contact_preview = '''<section class="section" id="contact-preview"><div class="shell">
<div class="sec-head reveal"><h2 class="sec-title" data-cms-text="field114">Get in touch</h2>
<p class="sec-lede" data-cms-text="field115">Contact me about painting commissions, exhibitions, teaching opportunities or collaborations.</p></div>
<a class="btn btn-gold" href="/contact/">Contact me</a>
<a class="btn" href="mailto:kasvitha1994@gmail.com" data-cms-href="field123">Email</a>
<a class="btn" href="https://wa.me/94752424419" data-cms-href="field128">WhatsApp</a>
</div></section>'''
gallery_preview = sections['GALLERY'].replace('</section>', action('/gallery/', 'View all artworks') + '</section>')
awards_preview = sections['AWARDS'].replace('</section>', action('/awards-exhibitions/', 'View awards and exhibitions') + '</section>')
contents = {
    'home': sections['HERO'] + gallery_preview + about_preview + sections['STATS'] + awards_preview + contact_preview,
    'gallery': sections['GALLERY'],
    'about': sections['ABOUT'] + sections['EXPERIENCE'] + sections['EDUCATION'] + sections['SKILLS'],
    'awards': sections['AWARDS'] + sections['EXHIBITIONS'],
    'research': sections['RESEARCH'],
    'contact': sections['CONTACT'],
}
# Every section retains a shareable anchor on its own page.
targets = {'home': '/', 'gallery': '/gallery/', 'about': '/about/', 'awards': '/awards-exhibitions/',
           'exhibitions': '/awards-exhibitions/#exhibitions', 'research': '/research/',
           'experience': '/about/#experience', 'education': '/about/#education', 'skills': '/about/#skills', 'contact': '/contact/'}
for key, (folder, label, description) in pages.items():
    page = base
    title = 'Somasekaram Kasvitha - Artist & Painter' if key == 'home' else label + ' | Somasekaram Kasvitha'
    url = 'https://kasvitha-artist.vercel.app/' + folder
    page = re.sub(r'<title>.*?</title>', '<title>'+html.escape(title)+'</title>', page, count=1)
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
    if key != 'home':
        page = re.sub(r'<h2 class="sec-title"([^>]*)>(.*?)</h2>', r'<h1 class="sec-title"\1>\2</h1>', page, count=1)
    destination = ROOT / folder
    destination.mkdir(parents=True, exist_ok=True)
    (destination / 'index.html').write_text(page, encoding='utf-8')

sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for folder, _, _ in pages.values():
    sitemap += '  <url><loc>https://kasvitha-artist.vercel.app/'+folder+'</loc></url>\n'
(ROOT / 'sitemap.xml').write_text(sitemap+'</urlset>\n', encoding='utf-8')
print('Built 6 pages with shared CSS and JavaScript.')
