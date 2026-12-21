(async function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $  = function(s,c){return (c||document).querySelector(s);};
  var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));};
  var esc = function(s){return String(s).replace(/[&<>"']/g,function(m){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m];});};

  var legacyPages = { '#about':'/about/', '#education':'/education-experience/#education', '#skills':'/education-experience/#skills',
    '#experience':'/education-experience/#experience', '#awards':'/awards-exhibitions/', '#exhibitions':'/awards-exhibitions/#exhibitions',
    '#research':'/research/', '#contact':'/contact/' };
  if((document.body.dataset.page === 'home' || (document.body.dataset.page === 'about' && ['#education','#skills','#experience'].includes(location.hash))) && legacyPages[location.hash]) {
    window.location.replace(legacyPages[location.hash]); return;
  }
  function assetURL(value){
    return /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value) ? value : '/' + value;
  }
  var cms = await window.KasvithaCMS.load();
  $("#privacyLink").addEventListener("click", function(event){ event.preventDefault(); $("#privacy-dialog").showModal(); });
  /* ---------- Data ---------- */
  var SKILLS = [
    ["Painting and drawing","Working in oil, watercolour and mixed media, including portraits, landscapes and traditional subjects."],
    ["Creative development","Developing original ideas and turning them into finished artworks."],
    ["Art teaching","Teaching studio lessons and giving feedback to undergraduate art students."],
    ["Workshop leadership","Leading art workshops, group projects and community activities."],
    ["Visual communication","Using images to communicate ideas clearly to different audiences."],
    ["Art and design","Applying design skills to print, layouts and visual identity."],
    ["Graphic design","NVQ Level 4 training in computer graphic design."],
    ["Time management","Preparing and completing artwork for exhibition deadlines."]
  ];

  var AWARDS = [
    {y:"2024",t:"Kalawant Award",o:"Lalit Kala Academy",l:"Uttar Pradesh, India",d:"Awarded at a group show of visual and performing arts."},
    {y:"2024",t:"28th Annual Art Exhibition Award (Painting)",o:"Department of Fine Arts, Kurukshetra University",l:"Haryana, India",d:"Painting award at the university's 28th annual exhibition."},
    {y:"2024",t:"International Art Maestro Award - 1st Position",o:"Kavitha Art Gallery",l:"Kolkata, West Bengal, India",d:"First position in the 4th International Online Art Exhibition and Competition."},
    {y:"2024",t:"International Roerich Memorial Trust Award",o:"International Roerich Memorial Trust",l:"Naggar, Kullu, Himachal Pradesh, India",d:"Awarded during an international exhibition and workshop."},
    {y:"2023",t:"Award of Honor",o:"Directorate of Distance Education",l:"Kurukshetra, Haryana, India",d:"Recognition at the Wall Painting Workshop-cum-Competition."},
    {y:"2022",t:"Maulana Azad Scholarship",o:"Government of India",l:"India",d:"National scholarship supporting the Master of Fine Arts in Painting."},
    {y:"2022",t:"Honor of Achieving Through Learning",o:"Navaladi Ganesha Community Development Organization",l:"Central Camp, Ampara, Sri Lanka",d:"Community honour for academic and artistic achievement."}
  ];

  var EX = [
    {y:"2024",t:"Visual and Performing Art Exhibition “Kalawant”",p:"Lalit Kala Academy, Uttar Pradesh",c:"India"},
    {y:"2024",t:"International Art Exhibition",p:"Classic Art Gallery, Lalitpur, Kathmandu",c:"Nepal"},
    {y:"2024",t:"29th International Art Exhibition",p:"Punjab Kala Bhawan, Chandigarh",c:"India"},
    {y:"2024",t:"Exhibition & Workshop of Painting, Sculpture, Photography",p:"Kullu, Manali, Himachal Pradesh",c:"India"},
    {y:"2024",t:"“Mythic” Solo Painting Art Exhibition",p:"Kurukshetra University, Haryana",c:"India"},
    {y:"2024",t:"28th Annual Art Exhibition",p:"Kurukshetra University, Haryana",c:"India"},
    {y:"2023",t:"27th Annual Art Exhibition",p:"Kurukshetra University, Kurukshetra",c:"India"},
    {y:"2021",t:"“Art Diary” Solo Exhibition",p:"Swami Vipulanandha Institute of Aesthetic Studies, Batticaloa",c:"Sri Lanka"},
    {y:"2021",t:"Workshop - The Role of Youth in Reconciliation",p:"Batticaloa",c:"Sri Lanka"},
    {y:"2020",t:"Kalaiyaazhi Art's Festival - Painting & Sculpture Exhibition",p:"Swami Vipulanandha Institute of Aesthetic Studies, Batticaloa",c:"Sri Lanka"},
    {y:"2019",t:"Workshop for Children",p:"Batticaloa",c:"Sri Lanka"},
    {y:"2017",t:"Wood Cut Printing Exhibition",p:"Swami Vipulanandha Institute of Aesthetic Studies, Batticaloa",c:"Sri Lanka"},
    {y:"2017",t:"Exhibition in Art and Craft",p:"Batticaloa",c:"Sri Lanka"}
  ];

  /* Gallery slots - replace src:null with a real image path under img/ */
    var ART = [];

  if(cms){
    SKILLS = cms.collections.skills.map(function(s){ return [s.title,s.description]; });
    AWARDS = cms.collections.awards;
    EX = cms.collections.exhibitions;
    ART = cms.collections.artworks;
    if(document.body.dataset.page === 'home') {
      ART = ART.slice(0, 6);
      AWARDS = AWARDS.slice(0, 3);
    }
  }
  /* ---------- Loader ---------- */
  function finishLoad(){
    var l = $("#loader"); if(!l) return;
    l.classList.add("done");
    document.body.classList.remove("is-loading");
    setTimeout(function(){ if(l.parentNode) l.parentNode.removeChild(l); }, 800);
  }
  if(document.readyState === "complete") setTimeout(finishLoad, reduce?0:650);
  else window.addEventListener("load", function(){ setTimeout(finishLoad, reduce?0:650); });
  setTimeout(finishLoad, 4000);
  window.KasvithaCMS.finishLoading = finishLoad;

  /* ---------- Year ---------- */
  $("#yr").textContent = new Date().getFullYear();

if ($("#skillGrid")) {
  /* ---------- Render skills ---------- */
  $("#skillGrid").innerHTML = SKILLS.map(function(s){
    return '<article class="glass skill reveal">'+
      '<span class="ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2 15 9l7 .6-5.3 4.6L18.3 21 12 17.3 5.7 21l1.6-6.8L2 9.6 9 9z"/></svg></span>'+
      '<h3>'+esc(s[0])+'</h3><p>'+esc(s[1])+'</p><div class="bar" aria-hidden="true"><i></i></div></article>';
  }).join("");


}
if ($("#awardGrid")) {
  /* ---------- Render awards ---------- */
  $("#awardGrid").innerHTML = AWARDS.map(function(a){
    return '<article class="glass award reveal"><div class="top">'+
      '<span class="medal" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-2 7 5.5-3 5.5 3-2-7"/></svg></span>'+
      '<span class="yr">'+esc(a.y)+'</span></div>'+
      '<h3>'+esc(a.t)+'</h3><p class="org">'+esc(a.o)+'</p><p class="loc">'+esc(a.l)+'</p>'+
      '<p class="desc">'+esc(a.d)+'</p></article>';
  }).join("");


}
if ($("#exList")) {
  /* ---------- Render exhibitions ---------- */
  var exList = $("#exList");
  exList.innerHTML = EX.map(function(e){
    return '<div class="tl-item reveal" data-country="'+esc(e.c)+'"><div class="glass tl-card">'+
      '<span class="tl-year">'+esc(e.y)+' · '+esc(e.c)+'</span>'+
      '<h3>'+esc(e.t)+'</h3><p>'+esc(e.p)+'</p></div></div>';
  }).join("");

  $$("[data-exfilter]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var f = btn.getAttribute("data-exfilter");
      $$("[data-exfilter]").forEach(function(b){ b.setAttribute("aria-pressed", String(b===btn)); });
      var shown = 0;
      $$("#exList .tl-item").forEach(function(it){
        var ok = f==="all" || it.getAttribute("data-country")===f;
        it.hidden = !ok; if(ok) shown++;
      });
      $("#exEmpty").hidden = shown>0;
      cacheOffsets();
    });
  });


}
if ($("#masonry")) {
  /* ---------- Render gallery ---------- */
  if(cms){
    var galleryFilters = document.querySelector('#gallery .filters');
    galleryFilters.innerHTML = '<button class="chip" data-gfilter="all" aria-pressed="true">All</button>' + window.KasvithaCMS.getCategories(cms).map(function(category){
      return '<button class="chip" data-gfilter="'+esc(category.id)+'" aria-pressed="false">'+esc(category.label)+'</button>';
    }).join('');
  }
  var mason = $("#masonry");
  function artHTML(a,i){
    var inner = a.src
      ? '<img src="'+esc(assetURL(a.src))+'" alt="'+esc(a.t)+', '+esc(a.cat)+', '+esc(a.y)+'" loading="lazy" decoding="async" width="800" height="'+(a.h*2)+'" />'
      : '<div class="canvasph" style="height:'+a.h+'px">'+esc(a.cat)+'</div>';
    return '<button class="art reveal" type="button" data-i="'+i+'" data-cat="'+esc(a.c)+'" '+
      'data-q="'+esc((a.t+" "+a.cat+" "+a.y).toLowerCase())+'" aria-label="Open '+esc(a.t)+' in full screen">'+
      inner+'<span class="meta"><b>'+esc(a.t)+'</b><small>'+esc(a.cat)+' · '+esc(a.y)+'</small></span></button>';
  }
  mason.innerHTML = ART.map(artHTML).join("");

  var gFilter = "all", gQuery = "";
  var showAllArtworks = false;

  function applyGallery(){
    var matching = [];
    $$(".art", mason).forEach(function(el){
      var ok = (gFilter==="all" || el.getAttribute("data-cat")===gFilter) &&
               (!gQuery || el.getAttribute("data-q").indexOf(gQuery)>-1);
      if(ok) {
        matching.push(el);
      } else {
        el.style.display = "none";
      }
    });

    var shown = 0;
    var limit = 20;
    matching.forEach(function(el, idx) {
      if(showAllArtworks || idx < limit) {
        el.style.display = "";
        shown++;
      } else {
        el.style.display = "none";
      }
    });

    var pag = $("#galleryPagination");
    if(matching.length > limit) {
      pag.style.display = "flex";
      $("#btnShowMore span").textContent = showAllArtworks ? "Show Less" : "Show More";
    } else {
      pag.style.display = "none";
    }

    $("#galEmpty").textContent = ART.length ? "No artworks match your search." : "New artworks will be added soon.";
    $("#galEmpty").hidden = shown > 0;
    if(typeof cacheOffsets === "function" && sections) cacheOffsets();
  }

  $("#btnShowMore").addEventListener("click", function(){
    showAllArtworks = !showAllArtworks;
    applyGallery();
    if(!showAllArtworks) {
      $("#gallery").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
  });

  $$("[data-gfilter]").forEach(function(btn){
    btn.addEventListener("click", function(){
      gFilter = btn.getAttribute("data-gfilter");
      $$("[data-gfilter]").forEach(function(b){ b.setAttribute("aria-pressed", String(b===btn)); });
      showAllArtworks = false;
      applyGallery();
    });
  });
  var st;
  $("#gsearch").addEventListener("input", function(e){
    clearTimeout(st); var v = e.target.value.trim().toLowerCase();
    st = setTimeout(function(){
      gQuery = v;
      showAllArtworks = false;
      applyGallery();
    }, 140);
  });

  applyGallery();

  /* ---------- Lightbox ---------- */
  var lb = $("#lb"), lbFig = $("#lbFig"), lbIndex = 0, photoIndex = 0, lastFocus = null;
  function visibleArts(){ return $$(".art", mason).filter(function(el){ return el.style.display!=="none"; }); }
  function paint(){
    var els = visibleArts(); if(!els.length) return;
    if(lbIndex<0) lbIndex = els.length-1;
    if(lbIndex>=els.length) lbIndex = 0;
    var a = ART[Number(els[lbIndex].getAttribute("data-i"))];
    var photos = window.KasvithaCMS.getArtworkImages(a);
    if(photoIndex >= photos.length) photoIndex = 0;
    if(photoIndex < 0) photoIndex = photos.length-1;
    var photo = photos[photoIndex] || a;
    $("#lbPrev").setAttribute('aria-label',photos.length>1?'Previous photo':'Previous artwork');
    $("#lbNext").setAttribute('aria-label',photos.length>1?'Next photo':'Next artwork');
    var details = [a.cat, a.y];
    if (a.m) details.push(a.m);
    if (a.s) details.push(a.s);
    if(photos.length > 1) details.push('Photo '+(photoIndex+1)+' of '+photos.length);
    var fullSource = assetURL(photo.originalSrc || photo.src);
    lbFig.innerHTML = (fullSource
      ? '<img class="lb-main-image" src="'+esc(fullSource)+'" alt="'+esc(a.t)+(photos.length>1?' — photo '+(photoIndex+1):'')+'" decoding="async" />'
      : '<div>'+esc(a.cat)+' - image coming soon</div>')+
      '<figcaption>'+esc(a.t)+'<small>'+esc(details.join(" · "))+'</small></figcaption>';
    if(photo.originalSrc){
      var originalLink = document.createElement("a"); originalLink.href = assetURL(photo.originalSrc); originalLink.target = "_blank"; originalLink.rel = "noopener";
      originalLink.textContent = "Open original image ↗"; originalLink.style.cssText = "display:inline-block;margin-top:12px;color:var(--gold);font-size:.8rem";
      lbFig.appendChild(originalLink);
      var fullImage = lbFig.querySelector("img");
      if(fullImage) fullImage.addEventListener("error", function(){
        if(photo.src && photo.src !== fullSource){ fullImage.src = assetURL(photo.src); originalLink.textContent = "Original unavailable — showing preview. Retry original ↗"; }
      }, {once:true});
    }
    if(photos.length > 1){
      var strip = document.createElement('nav'); strip.className = 'lb-photos'; strip.setAttribute('aria-label','Photos of '+a.t);
      photos.forEach(function(item,index){
        var thumb = document.createElement('button'); thumb.type='button'; thumb.setAttribute('aria-label','View photo '+(index+1)); thumb.setAttribute('aria-pressed',String(index===photoIndex));
        var thumbnail=document.createElement('img'); thumbnail.src=assetURL(item.src); thumbnail.alt='Photo '+(index+1); thumbnail.loading='lazy'; thumb.appendChild(thumbnail);
        thumb.addEventListener('click',function(){ photoIndex=index; paint(); var current=lbFig.querySelector('.lb-photos button[aria-pressed="true"]'); if(current) current.focus(); }); strip.appendChild(thumb);
      });
      lbFig.appendChild(strip);
    }
    if(els.length>1){
      var workNav=document.createElement('nav'); workNav.className='lb-work-nav'; workNav.setAttribute('aria-label','Browse artworks');
      [-1,1].forEach(function(direction){
        var control=document.createElement('button'); control.type='button'; control.textContent=direction<0?'← Previous painting':'Next painting →';
        control.addEventListener('click',function(){ lbIndex+=direction; photoIndex=0; paint(); $("#lbX").focus(); }); workNav.appendChild(control);
      });
      lbFig.appendChild(workNav);
    }
  }
  function movePreview(direction){
    var els=visibleArts(); if(!els.length) return;
    var artwork=ART[Number(els[lbIndex].getAttribute('data-i'))];
    var photos=window.KasvithaCMS.getArtworkImages(artwork);
    if(photos.length>1){ photoIndex=(photoIndex+direction+photos.length)%photos.length; }
    else { lbIndex+=direction; photoIndex=0; }
    paint();
  }
  function openLB(i){
    lastFocus = document.activeElement; lbIndex = i; photoIndex=0;
    lb.classList.add("open"); document.body.style.overflow="hidden"; paint(); $("#lbX").focus();
  }
  function closeLB(){
    lb.classList.remove("open"); document.body.style.overflow="";
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  mason.addEventListener("click", function(e){
    var el = e.target.closest(".art"); if(!el) return;
    openLB(visibleArts().indexOf(el));
  });
  $("#lbX").addEventListener("click", closeLB);
  $("#lbPrev").addEventListener("click", function(){ movePreview(-1); });
  $("#lbNext").addEventListener("click", function(){ movePreview(1); });
  lb.addEventListener("click", function(e){ if(e.target===lb) closeLB(); });
  document.addEventListener("keydown", function(e){
    if(!lb.classList.contains("open")) return;
    if(e.key==="Escape") closeLB();
    if(e.key==="ArrowLeft"){ e.preventDefault(); movePreview(-1); }
    if(e.key==="ArrowRight"){ e.preventDefault(); movePreview(1); }
    if(e.key==="Tab"){
      var f = $$("button:not([disabled]),a[href]", lb);
      var first = f[0], last = f[f.length-1];
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });


}
  /* ---------- Reveal + counters ---------- */
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting) return;
      en.target.classList.add("in");
      var n = en.target.querySelector("[data-count]");
      if(n && !n.dataset.done){ n.dataset.done="1"; countUp(n); }
      io.unobserve(en.target);
    });
  }, {threshold:.12, rootMargin:"0px 0px -8% 0px"});
  function observeAll(){ $$(".reveal").forEach(function(el){ if(!el.classList.contains("in")) io.observe(el); }); }
  observeAll();

  function countUp(el){
    var target = Number(el.getAttribute("data-count"))||0;
    var suffix = el.getAttribute("data-suffix")||"";
    if(reduce){ el.textContent = target+suffix; return; }
    var start = performance.now(), dur = 1400;
    (function tick(now){
      var p = Math.min(1,(now-start)/dur);
      el.textContent = Math.round(target*(1-Math.pow(1-p,3)))+suffix;
      if(p<1) requestAnimationFrame(tick);
    })(start);
  }

  /* ---------- Nav ---------- */
  var nav = $("#nav"), burger = $("#burger");
  burger.addEventListener("click", function(){
    var open = burger.getAttribute("aria-expanded")==="true";
    burger.setAttribute("aria-expanded", String(!open));
    burger.setAttribute("aria-label", open?"Open menu":"Close menu");
    nav.classList.toggle("open", !open);
    document.body.style.overflow = open ? "" : "hidden";
  });
  $$("#menu a").forEach(function(a){
    a.addEventListener("click", function(){
      nav.classList.remove("open"); burger.setAttribute("aria-expanded","false");
      document.body.style.overflow = "";
    });
  });

  var sections = $$("main section[id]");
  var links = $$("#menu a");
  var sectionOffsets = [];

  function cacheOffsets(){
    sectionOffsets = sections.map(function(s){
      return { id: s.id, top: s.offsetTop };
    });
  }
  cacheOffsets();
  window.addEventListener("load", cacheOffsets);
  window.addEventListener("resize", cacheOffsets);
  if(window.ResizeObserver) new ResizeObserver(cacheOffsets).observe(document.querySelector("main"));

  function onScroll(){
    var y = window.scrollY || document.documentElement.scrollTop;
    nav.classList.toggle("stuck", y>40);
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    $("#progress").style.width = (docH>0 ? (y/docH)*100 : 0)+"%";
    $("#toTop").classList.toggle("show", y>500);

    var cur = sectionOffsets[0] ? sectionOffsets[0].id : "";
    for(var i = 0; i < sectionOffsets.length; i++){
      if(sectionOffsets[i].top - 140 <= y){
        cur = sectionOffsets[i].id;
      }
    }
    links.forEach(function(l){ l.classList.toggle("active", l.dataset.pageKey===document.body.dataset.page); });
  }
  var ticking = false;
  window.addEventListener("scroll", function(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){ onScroll(); ticking=false; });
  }, {passive:true});
  onScroll();

  if(location.hash){
    var anchor = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if(anchor) requestAnimationFrame(function(){ anchor.scrollIntoView({behavior:"instant"}); cacheOffsets(); onScroll(); });
  }

  $("#toTop").addEventListener("click", function(){
    window.scrollTo({top:0, behavior: reduce?"auto":"smooth"});
  });

if ($("#typed")) {
  /* ---------- Typing effect ---------- */
  var words = ["Painter","MFA in Painting","Art Educator","Researcher"];
  if(cms && cms.settings.roles) words = cms.settings.roles.split("\n").map(function(word){ return word.trim(); }).filter(Boolean);
  if(!words.length) words = ["Painter"];
  var tEl = $("#typed");
  if(reduce){ tEl.textContent = words[0]; tEl.style.borderRight="none"; }
  else {
    var wi=0, ci=0, del=false;
    (function type(){
      var w = words[wi];
      tEl.textContent = w.slice(0, ci);
      if(!del && ci<w.length){ ci++; setTimeout(type,85); }
      else if(!del){ del=true; setTimeout(type,1700); }
      else if(ci>0){ ci--; setTimeout(type,38); }
      else { del=false; wi=(wi+1)%words.length; setTimeout(type,240); }
    })();
  }


}
  /* ---------- Particles ---------- */
  if(!reduce && $("#particles")){
    var pc = $("#particles"), cols = ["#D4AF37","#7C3AED","#2563EB","#E5E7EB"], frag = document.createDocumentFragment();
    for(var i=0;i<26;i++){
      var d = document.createElement("span");
      var sz = 3 + Math.random()*7;
      d.className = "dot";
      d.style.cssText = "width:"+sz+"px;height:"+sz+"px;left:"+(Math.random()*100)+"%;bottom:-10vh;"+
        "background:"+cols[i%cols.length]+";animation-duration:"+(14+Math.random()*18)+"s;"+
        "animation-delay:-"+(Math.random()*20)+"s";
      frag.appendChild(d);
    }
    pc.appendChild(frag);
  }

  /* ---------- Liquid Glass AI Particle System ---------- */
  if(!reduce && window.matchMedia("(hover:hover)").matches){
    var bCanvas = $("#bubbleCanvas");
    var bCtx = bCanvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var bW, bH;

    function resizeBubbleCanvas(){
      bW = window.innerWidth;
      bH = window.innerHeight;
      bCanvas.width = bW * dpr;
      bCanvas.height = bH * dpr;
      bCanvas.style.width = bW + "px";
      bCanvas.style.height = bH + "px";
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeBubbleCanvas();
    window.addEventListener("resize", resizeBubbleCanvas);

    /* ---------- Config ---------- */
    var PI2 = Math.PI * 2;
    var MAX_PARTICLES = 60;
    var TRAIL_LENGTH = 18;
    var CONNECT_DIST = 140;
    var ORB_RADIUS = 28;
    var ORB_LERP = 0.12;

    /* ---------- State ---------- */
    var mouseX = -500, mouseY = -500;
    var orbX = -500, orbY = -500;
    var prevOrbX = -500, prevOrbY = -500;
    var mouseSpeed = 0;
    var globalTime = 0;
    var trail = [];
    var particles = [];
    var pulseRings = [];
    var isHot = false;

    /* ---------- Particle ---------- */
    function Particle(x, y, fromTrail){
      var angle = Math.random() * PI2;
      var dist = fromTrail ? (8 + Math.random() * 22) : (20 + Math.random() * 60);
      this.x = x + Math.cos(angle) * dist;
      this.y = y + Math.sin(angle) * dist;
      this.originX = this.x;
      this.originY = this.y;
      this.vx = (Math.random() - 0.5) * 0.6;
      this.vy = (Math.random() - 0.5) * 0.6;
      this.r = 1.2 + Math.random() * 2.8;
      this.life = 0;
      this.maxLife = fromTrail ? (50 + Math.random() * 60) : (120 + Math.random() * 180);
      this.hue = 200 + Math.random() * 40;  /* blue-cyan range */
      this.sat = 65 + Math.random() * 30;
      this.light = 60 + Math.random() * 25;
      this.orbitAngle = angle;
      this.orbitSpeed = (0.005 + Math.random() * 0.015) * (Math.random() < 0.5 ? 1 : -1);
      this.orbitRadius = dist;
      this.floatPhase = Math.random() * PI2;
      this.floatAmp = 0.15 + Math.random() * 0.3;
      this.floatFreq = 0.01 + Math.random() * 0.02;
      this.alive = true;
      this.fromTrail = fromTrail;
    }

    /* ---------- PulseRing ---------- */
    function PulseRing(x, y){
      this.x = x; this.y = y;
      this.r = 8; this.maxR = 60 + Math.random() * 40;
      this.life = 0; this.maxLife = 40;
      this.alive = true;
    }

    /* ---------- Spawn helpers ---------- */
    function spawnParticle(x, y, fromTrail){
      if(particles.length < MAX_PARTICLES){
        particles.push(new Particle(x, y, fromTrail));
      } else {
        for(var i = 0; i < particles.length; i++){
          if(!particles[i].alive){
            particles[i] = new Particle(x, y, fromTrail);
            return;
          }
        }
      }
    }

    function spawnPulse(x, y){
      if(pulseRings.length < 8){
        pulseRings.push(new PulseRing(x, y));
      } else {
        for(var i = 0; i < pulseRings.length; i++){
          if(!pulseRings[i].alive){ pulseRings[i] = new PulseRing(x, y); return; }
        }
      }
    }

    /* ---------- Drawing: Glass Orb ---------- */
    function drawOrb(x, y, speed, time){
      var breathe = 1 + Math.sin(time * 0.003) * 0.06;
      var speedScale = 1 + Math.min(speed * 0.008, 0.35);
      var r = ORB_RADIUS * breathe * speedScale;
      var hotScale = isHot ? 1.35 : 1;
      r *= hotScale;

      bCtx.save();

      /* --- Ambient glow --- */
      var g1 = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r * 3.2);
      g1.addColorStop(0, "rgba(100,180,255," + (0.06 * hotScale) + ")");
      g1.addColorStop(0.4, "rgba(80,140,240,0.025)");
      g1.addColorStop(1, "rgba(60,100,220,0)");
      bCtx.fillStyle = g1;
      bCtx.beginPath(); bCtx.arc(x, y, r * 3.2, 0, PI2); bCtx.fill();

      /* --- Outer glass shell --- */
      var g2 = bCtx.createRadialGradient(
        x - r * 0.2, y - r * 0.2, r * 0.05,
        x + r * 0.05, y + r * 0.05, r
      );
      g2.addColorStop(0, "rgba(180,220,255,0.10)");
      g2.addColorStop(0.35, "rgba(120,170,240,0.06)");
      g2.addColorStop(0.7, "rgba(80,130,220,0.03)");
      g2.addColorStop(1, "rgba(60,100,200,0.005)");
      bCtx.fillStyle = g2;
      bCtx.beginPath(); bCtx.arc(x, y, r, 0, PI2); bCtx.fill();

      /* --- Refraction ring --- */
      bCtx.strokeStyle = "rgba(160,200,255," + (0.12 + Math.sin(time * 0.004) * 0.04) + ")";
      bCtx.lineWidth = 0.7;
      bCtx.beginPath(); bCtx.arc(x, y, r * 0.88, 0, PI2); bCtx.stroke();

      /* --- Secondary faint ring (depth) --- */
      bCtx.strokeStyle = "rgba(130,180,255,0.05)";
      bCtx.lineWidth = 0.4;
      bCtx.beginPath(); bCtx.arc(x, y, r * 0.72, 0, PI2); bCtx.stroke();

      /* --- Primary specular highlight (top-left) --- */
      var hx = x - r * 0.3, hy = y - r * 0.3, hr = r * 0.35;
      var hg = bCtx.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hg.addColorStop(0, "rgba(255,255,255,0.45)");
      hg.addColorStop(0.4, "rgba(220,240,255,0.12)");
      hg.addColorStop(1, "rgba(200,230,255,0)");
      bCtx.fillStyle = hg;
      bCtx.beginPath(); bCtx.arc(hx, hy, hr, 0, PI2); bCtx.fill();

      /* --- Secondary specular (bottom-right, faint) --- */
      var h2x = x + r * 0.2, h2y = y + r * 0.25, h2r = r * 0.12;
      var h2g = bCtx.createRadialGradient(h2x, h2y, 0, h2x, h2y, h2r);
      h2g.addColorStop(0, "rgba(200,230,255,0.25)");
      h2g.addColorStop(1, "rgba(200,230,255,0)");
      bCtx.fillStyle = h2g;
      bCtx.beginPath(); bCtx.arc(h2x, h2y, h2r, 0, PI2); bCtx.fill();

      /* --- Inner holographic shimmer arc --- */
      var shimAngle = (time * 0.002) % PI2;
      bCtx.strokeStyle = "rgba(160,220,255," + (0.08 + Math.sin(time * 0.005) * 0.04) + ")";
      bCtx.lineWidth = 0.5;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.55, shimAngle, shimAngle + Math.PI * 0.6);
      bCtx.stroke();

      bCtx.restore();
    }

    /* ---------- Drawing: Energy Trail ---------- */
    function drawTrail(){
      if(trail.length < 2) return;
      bCtx.save();

      for(var layer = 0; layer < 2; layer++){
        bCtx.beginPath();
        bCtx.moveTo(trail[0].x, trail[0].y);

        for(var i = 1; i < trail.length - 1; i++){
          var xc = (trail[i].x + trail[i+1].x) * 0.5;
          var yc = (trail[i].y + trail[i+1].y) * 0.5;
          bCtx.quadraticCurveTo(trail[i].x, trail[i].y, xc, yc);
        }
        var last = trail[trail.length - 1];
        bCtx.lineTo(last.x, last.y);

        if(layer === 0){
          /* Wider glow pass */
          bCtx.strokeStyle = "rgba(80,160,255,0.06)";
          bCtx.lineWidth = 12;
          bCtx.lineCap = "round";
          bCtx.stroke();
        } else {
          /* Core bright line */
          var tGrad = bCtx.createLinearGradient(
            trail[0].x, trail[0].y,
            last.x, last.y
          );
          tGrad.addColorStop(0, "rgba(100,180,255,0)");
          tGrad.addColorStop(0.4, "rgba(120,190,255,0.15)");
          tGrad.addColorStop(1, "rgba(160,210,255,0.3)");
          bCtx.strokeStyle = tGrad;
          bCtx.lineWidth = 1.8;
          bCtx.lineCap = "round";
          bCtx.stroke();
        }
      }
      bCtx.restore();
    }

    /* ---------- Drawing: Particle ---------- */
    function drawParticle(p){
      var prog = p.life / p.maxLife;
      var fadeIn = Math.min(1, p.life / 10);
      var fadeOut = prog > 0.65 ? 1 - (prog - 0.65) / 0.35 : 1;
      var a = fadeIn * fadeOut;
      if(a < 0.01) return;

      var r = p.r * (0.6 + fadeIn * 0.4) * (1 - prog * 0.3);
      if(r < 0.3) return;

      bCtx.save();

      /* Glow */
      var pg = bCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      pg.addColorStop(0, "hsla(" + p.hue + "," + p.sat + "%," + p.light + "%," + (a * 0.12) + ")");
      pg.addColorStop(1, "hsla(" + p.hue + "," + p.sat + "%," + p.light + "%,0)");
      bCtx.fillStyle = pg;
      bCtx.beginPath(); bCtx.arc(p.x, p.y, r * 4, 0, PI2); bCtx.fill();

      /* Core */
      var cg = bCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      cg.addColorStop(0, "hsla(" + p.hue + "," + (p.sat + 10) + "%," + (p.light + 20) + "%," + (a * 0.8) + ")");
      cg.addColorStop(0.6, "hsla(" + p.hue + "," + p.sat + "%," + p.light + "%," + (a * 0.3) + ")");
      cg.addColorStop(1, "hsla(" + p.hue + "," + p.sat + "%," + p.light + "%,0)");
      bCtx.fillStyle = cg;
      bCtx.beginPath(); bCtx.arc(p.x, p.y, r, 0, PI2); bCtx.fill();

      bCtx.restore();
    }

    /* ---------- Drawing: Neural Connections ---------- */
    function drawConnections(time){
      var alive = [];
      for(var i = 0; i < particles.length; i++){
        if(particles[i].alive) alive.push(particles[i]);
      }
      /* Add orb center as a "node" */
      alive.push({x: orbX, y: orbY, hue: 215, sat: 80, light: 75, life: 50, maxLife: 100});

      bCtx.save();
      for(var a = 0; a < alive.length; a++){
        for(var b = a + 1; b < alive.length; b++){
          var dx = alive[a].x - alive[b].x;
          var dy = alive[a].y - alive[b].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if(dist < CONNECT_DIST){
            var strength = 1 - dist / CONNECT_DIST;
            var pulseFade = 0.5 + Math.sin(time * 0.003 + a * 0.5) * 0.25;
            var alpha = strength * strength * 0.14 * pulseFade;

            /* Data flow pulse along the connection */
            var flowPos = ((time * 0.002 + a * 0.3) % 1);
            var flowX = alive[a].x + (alive[b].x - alive[a].x) * flowPos;
            var flowY = alive[a].y + (alive[b].y - alive[a].y) * flowPos;

            bCtx.strokeStyle = "rgba(130,190,255," + alpha + ")";
            bCtx.lineWidth = 0.4 + strength * 0.6;
            bCtx.beginPath();
            bCtx.moveTo(alive[a].x, alive[a].y);
            bCtx.lineTo(alive[b].x, alive[b].y);
            bCtx.stroke();

            /* Flow dot */
            if(strength > 0.3){
              var fg = bCtx.createRadialGradient(flowX, flowY, 0, flowX, flowY, 2.5);
              fg.addColorStop(0, "rgba(180,220,255," + (alpha * 3) + ")");
              fg.addColorStop(1, "rgba(180,220,255,0)");
              bCtx.fillStyle = fg;
              bCtx.beginPath(); bCtx.arc(flowX, flowY, 2.5, 0, PI2); bCtx.fill();
            }
          }
        }
      }
      bCtx.restore();
    }

    /* ---------- Drawing: Pulse Rings ---------- */
    function drawPulseRing(pr){
      var prog = pr.life / pr.maxLife;
      var a = (1 - prog) * 0.18;
      var r = pr.r + (pr.maxR - pr.r) * prog;
      bCtx.save();
      bCtx.strokeStyle = "rgba(120,180,255," + a + ")";
      bCtx.lineWidth = 1 * (1 - prog);
      bCtx.beginPath(); bCtx.arc(pr.x, pr.y, r, 0, PI2); bCtx.stroke();

      /* Second ring, slightly delayed */
      if(prog > 0.15){
        var prog2 = Math.max(0, prog - 0.15) / 0.85;
        var a2 = (1 - prog2) * 0.09;
        var r2 = pr.r + (pr.maxR * 0.7 - pr.r) * prog2;
        bCtx.strokeStyle = "rgba(160,210,255," + a2 + ")";
        bCtx.lineWidth = 0.5 * (1 - prog2);
        bCtx.beginPath(); bCtx.arc(pr.x, pr.y, r2, 0, PI2); bCtx.stroke();
      }
      bCtx.restore();
    }

    /* ---------- Mouse tracking ---------- */
    window.addEventListener("mousemove", function(e){
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, {passive: true});

    /* Click burst */
    document.addEventListener("click", function(e){
      spawnPulse(e.clientX, e.clientY);
      for(var i = 0; i < 8; i++){
        spawnParticle(e.clientX, e.clientY, false);
      }
    });

    /* ---------- Ambient particles (spawn once) ---------- */
    for(var ai = 0; ai < 14; ai++){
      var ax = Math.random() * bW;
      var ay = Math.random() * bH;
      var ap = new Particle(ax, ay, false);
      ap.maxLife = 600 + Math.random() * 400;
      ap.r = 0.8 + Math.random() * 1.5;
      ap.orbitRadius = 0;
      ap.vx = (Math.random() - 0.5) * 0.15;
      ap.vy = (Math.random() - 0.5) * 0.15;
      particles.push(ap);
    }

    /* ---------- Main Loop ---------- */
    var spawnAccum = 0;
    var lastTime = 0;

    (function mainLoop(now){
      requestAnimationFrame(mainLoop);
      if(!lastTime){ lastTime = now; return; }
      var dt = Math.min(now - lastTime, 50);
      lastTime = now;
      var dtF = dt / 16.667;
      globalTime = now;

      /* Smooth orb follow */
      prevOrbX = orbX;
      prevOrbY = orbY;
      orbX += (mouseX - orbX) * ORB_LERP;
      orbY += (mouseY - orbY) * ORB_LERP;

      var dx = orbX - prevOrbX;
      var dy = orbY - prevOrbY;
      mouseSpeed = Math.sqrt(dx * dx + dy * dy);

      /* Trail */
      trail.push({x: orbX, y: orbY});
      if(trail.length > TRAIL_LENGTH) trail.shift();

      /* Spawn trail particles */
      if(mouseSpeed > 1.5){
        spawnAccum += mouseSpeed * 0.04 * dtF;
        while(spawnAccum >= 1){
          spawnParticle(orbX, orbY, true);
          spawnAccum -= 1;
        }
      } else {
        spawnAccum *= 0.85;
      }

      /* Clear */
      bCtx.clearRect(0, 0, bW, bH);

      /* Draw trail */
      drawTrail();

      /* Draw neural connections */
      drawConnections(now);

      /* Update and draw pulse rings */
      for(var ri = pulseRings.length - 1; ri >= 0; ri--){
        var pr = pulseRings[ri];
        if(!pr.alive) continue;
        pr.life += dtF;
        if(pr.life >= pr.maxLife){ pr.alive = false; continue; }
        drawPulseRing(pr);
      }

      /* Update and draw particles */
      for(var pi = particles.length - 1; pi >= 0; pi--){
        var p = particles[pi];
        if(!p.alive) continue;
        p.life += dtF;
        if(p.life >= p.maxLife){ p.alive = false; continue; }

        /* Float + orbit near orb */
        p.floatPhase += p.floatFreq * dtF;
        if(p.fromTrail){
          /* Trail particles drift away */
          p.x += p.vx * dtF;
          p.y += p.vy * dtF + Math.sin(p.floatPhase) * p.floatAmp * dtF;
          p.vy -= 0.008 * dtF;  /* slight upward drift */
          p.vx *= (1 - 0.005 * dtF);
        } else if(p.orbitRadius > 0){
          /* Orbit particles follow orb loosely */
          p.orbitAngle += p.orbitSpeed * dtF;
          var targetX = orbX + Math.cos(p.orbitAngle) * p.orbitRadius;
          var targetY = orbY + Math.sin(p.orbitAngle) * p.orbitRadius + Math.sin(p.floatPhase) * 3;
          p.x += (targetX - p.x) * 0.03 * dtF;
          p.y += (targetY - p.y) * 0.03 * dtF;
        } else {
          /* Ambient floaters */
          p.x += p.vx * dtF + Math.sin(p.floatPhase) * p.floatAmp * dtF;
          p.y += p.vy * dtF + Math.cos(p.floatPhase * 0.7) * p.floatAmp * 0.5 * dtF;
        }

        drawParticle(p);
      }

      /* Draw orb last (on top) */
      drawOrb(orbX, orbY, mouseSpeed, now);

      /* Cleanup */
      if(particles.length > MAX_PARTICLES * 1.5){
        particles = particles.filter(function(p){ return p.alive; });
      }
      if(pulseRings.length > 12){
        pulseRings = pulseRings.filter(function(r){ return r.alive; });
      }
    })(0);

    /* ---------- Original cursor follower ---------- */
    var cur = $("#cursor"), cx=0, cy=0, tx=0, ty=0;
    window.addEventListener("mousemove", function(e){ tx=e.clientX; ty=e.clientY; }, {passive:true});
    (function loop(){ cx+=(tx-cx)*.18; cy+=(ty-cy)*.18;
      cur.style.transform = "translate("+cx+"px,"+cy+"px) translate(-50%,-50%)";
      requestAnimationFrame(loop); })();
    document.addEventListener("mouseover", function(e){
      isHot = !!e.target.closest("a,button,input,textarea");
      cur.classList.toggle("hot", isHot);
    });

    var tilt = $("#tilt"), wrap = $("#tiltWrap");
    if(wrap) wrap.addEventListener("mousemove", function(e){
      var r = wrap.getBoundingClientRect();
      var px = (e.clientX-r.left)/r.width-.5, py = (e.clientY-r.top)/r.height-.5;
      tilt.style.transform = "rotateY("+(px*9)+"deg) rotateX("+(-py*9)+"deg) translateZ(0)";
    });
    if(wrap) wrap.addEventListener("mouseleave", function(){ tilt.style.transform=""; });
  }

  /* ---------- Ripple ---------- */
  document.addEventListener("click", function(e){
    var b = e.target.closest(".btn"); if(!b || reduce) return;
    var r = b.getBoundingClientRect(), s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = "width:14px;height:14px;left:"+(e.clientX-r.left-7)+"px;top:"+(e.clientY-r.top-7)+"px";
    b.appendChild(s); setTimeout(function(){ s.remove(); }, 620);
  });

  /* ---------- Contact form ---------- */
  var form = $("#cform");
  if(form) form.addEventListener("submit", function(e){
    e.preventDefault();
    var f = {
      name:{el:$("#fname"), err:$("#e-name"), msg:"Please enter your name."},
      email:{el:$("#femail"), err:$("#e-email"), msg:"Please enter a valid email address."},
      subject:{el:$("#fsubject"), err:$("#e-subject"), msg:"Please add a subject."},
      message:{el:$("#fmsg"), err:$("#e-msg"), msg:"Please write a message."}
    };
    var ok = true, firstBad = null;
    Object.keys(f).forEach(function(k){
      var v = f[k].el.value.trim();
      var bad = !v || (k==="email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v));
      f[k].err.textContent = bad ? f[k].msg : "";
      f[k].el.setAttribute("aria-invalid", bad?"true":"false");
      if(bad){ ok=false; if(!firstBad) firstBad=f[k].el; }
    });
    if(!ok){ $("#fstatus").textContent=""; firstBad.focus(); return; }

    var body = "Name: "+f.name.el.value.trim()+"\nEmail: "+f.email.el.value.trim()+"\n\n"+f.message.el.value.trim();
    window.location.href = "mailto:"+encodeURIComponent(cms ? cms.settings.email : "kasvitha1994@gmail.com")+"?subject="+
      encodeURIComponent(f.subject.el.value.trim())+"&body="+encodeURIComponent(body);
    $("#fstatus").textContent = "Opening your email app… if nothing happens, write to "+(cms ? cms.settings.email : "kasvitha1994@gmail.com");
    form.reset();
  });

})().catch(function(error){ console.error("Portfolio could not initialise", error); document.body.classList.remove("is-loading"); var loader=document.getElementById("loader"); if(loader) loader.remove(); document.querySelectorAll(".reveal").forEach(function(el){el.classList.add("in");}); });
