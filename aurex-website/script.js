/* ================================================================
   LAVA DENTAL STUDIO — CINEMATIC JAVASCRIPT
   Features:
   • Lenis smooth scroll with momentum
   • Custom magnetic cursor
   • Magnetic buttons (all CTAs)
   • Film grain (animated canvas)
   • Full-screen navigation with image preview
   • Scroll velocity image distortion (skew on fast scroll)
   • Split title reveal (line by line blur+fade)
   • Character reveal animations
   • Hero parallax + zoom
   • Horizontal clinic scroll
   • Before/After slider with inertia
   • Rotating badge
   ================================================================ */

'use strict';

/* ================================================================
   UTILITIES
================================================================ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

/* ================================================================
   SCROLL VELOCITY TRACKER
================================================================ */
const scrollState = {
  current: 0,
  last: 0,
  velocity: 0,
  direction: 0
};

/* ================================================================
   1. FILM GRAIN (animated canvas noise)
================================================================ */
function initFilmGrain() {
  const canvas = document.getElementById('grain-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let frame = 0;

  function resize() {
    // Use lower resolution for performance, scale up via CSS
    canvas.width  = Math.round(window.innerWidth  * 0.4);
    canvas.height = Math.round(window.innerHeight * 0.4);
    canvas.style.width  = '100%';
    canvas.style.height = '100%';
    canvas.style.imageRendering = 'auto';
  }

  function drawGrain() {
    frame++;
    // Only redraw every 2nd frame for performance
    if (frame % 2 !== 0) {
      requestAnimationFrame(drawGrain);
      return;
    }

    const { width, height } = canvas;
    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i]     = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
    requestAnimationFrame(drawGrain);
  }

  resize();
  window.addEventListener('resize', resize);
  drawGrain();
}

/* ================================================================
   2. PAGE LOADER
================================================================ */
function initLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;

  const done = () => {
    loader.classList.add('out');
    document.body.classList.remove('is-loading');
    setTimeout(() => { loader.style.display = 'none'; }, 1100);
    triggerHeroReveal();
  };

  // Wait for fonts + images to be somewhat ready
  const minTime = new Promise(r => setTimeout(r, 2800));
  const loaded  = new Promise(r => {
    if (document.readyState === 'complete') r();
    else window.addEventListener('load', r);
  });

  Promise.all([minTime, loaded]).then(done);
}

/* ================================================================
   3. LENIS SMOOTH SCROLL
================================================================ */
let lenis;

function initLenis() {
  lenis = new Lenis({
    lerp: 0.075,         // inertia — lower = more sluggish/premium
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    infinite: false,
  });

  function raf(time) {
    lenis.raf(time);

    // Track velocity
    scrollState.current = lenis.scroll;
    scrollState.velocity = lenis.velocity;
    scrollState.direction = lenis.direction;

    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // Update our scroll state for parallax/distortion
  lenis.on('scroll', ({ scroll, velocity }) => {
    scrollState.current  = scroll;
    scrollState.velocity = velocity;
    onScroll(scroll, velocity);
  });
}

/* ================================================================
   4. CUSTOM CURSOR
================================================================ */
function initCursor() {
  const cursor = document.getElementById('cursor');
  if (!cursor || !window.matchMedia('(pointer: fine)').matches) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX  = mouseX, ringY = mouseY;

  const dot  = cursor.querySelector('.cursor-dot');
  const ring = cursor.querySelector('.cursor-ring');

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top  = mouseY + 'px';
  });

  function animRing() {
    ringX = lerp(ringX, mouseX, 0.12);
    ringY = lerp(ringY, mouseY, 0.12);
    ring.style.left = ringX + 'px';
    ring.style.top  = ringY + 'px';
    requestAnimationFrame(animRing);
  }
  animRing();

  // Hover states
  $$('a, button, .ba-container, [data-magnetic]').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });

  // Light sections
  $$('.philosophy, .results').forEach(sec => {
    sec.addEventListener('mouseenter', () => cursor.classList.add('is-light'));
    sec.addEventListener('mouseleave', () => cursor.classList.remove('is-light'));
  });
}

/* ================================================================
   5. MAGNETIC BUTTONS
================================================================ */
function initMagnetic() {
  if (!window.matchMedia('(pointer: fine)').matches) return;

  $$('[data-magnetic]').forEach(el => {
    const inner = el.querySelector('.magnetic-inner') || el;
    let animId;

    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;

      cancelAnimationFrame(animId);
      animId = requestAnimationFrame(() => {
        // Outer element — slight movement
        el.style.transform    = `translate(${dx * 0.28}px, ${dy * 0.28}px)`;
        // Inner element — slightly more movement for depth
        inner.style.transform = `translate(${dx * 0.12}px, ${dy * 0.12}px)`;
      });
    });

    el.addEventListener('mouseleave', () => {
      cancelAnimationFrame(animId);
      el.style.transition    = 'transform 0.6s cubic-bezier(0.34,1.56,0.64,1)';
      inner.style.transition = 'transform 0.6s cubic-bezier(0.34,1.56,0.64,1)';
      el.style.transform     = 'translate(0,0)';
      inner.style.transform  = 'translate(0,0)';

      setTimeout(() => {
        el.style.transition    = '';
        inner.style.transition = '';
      }, 600);
    });
  });
}

/* ================================================================
   6. FULL-SCREEN NAVIGATION
================================================================ */
function initFullscreenNav() {
  const fnav    = document.getElementById('fullscreen-nav');
  const burger  = document.getElementById('nav-burger');
  const closeBtn= document.getElementById('fn-close');
  const items   = $$('.fn-item');
  const panels  = $$('.fn-panel');
  const links   = $$('.fn-link');
  let isOpen    = false;

  function openNav() {
    isOpen = true;
    fnav.classList.add('open');
    fnav.setAttribute('aria-hidden', 'false');
    burger.classList.add('open');
    burger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }

  function closeNav() {
    isOpen = false;
    fnav.classList.remove('open');
    fnav.setAttribute('aria-hidden', 'true');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    // Deactivate all panels
    panels.forEach(p => p.classList.remove('active'));
    if (lenis) lenis.start();
  }

  burger.addEventListener('click', () => isOpen ? closeNav() : openNav());
  if (closeBtn) closeBtn.addEventListener('click', closeNav);

  // Hover: show background image
  items.forEach(item => {
    const imgKey = item.getAttribute('data-img');

    item.addEventListener('mouseenter', () => {
      panels.forEach(p => {
        p.classList.toggle('active', p.getAttribute('data-panel') === imgKey);
      });
    });
    item.addEventListener('mouseleave', () => {
      panels.forEach(p => p.classList.remove('active'));
    });
  });

  // Close on nav link click
  links.forEach(link => {
    link.addEventListener('click', () => {
      closeNav();
      // Let close animation play, then scroll
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target && lenis) {
          setTimeout(() => lenis.scrollTo(target, { offset: -80, duration: 1.4 }), 900);
        }
      }
    });
  });

  // ESC key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) closeNav();
  });
}

/* ================================================================
   7. NAV — SCROLL BEHAVIOR
================================================================ */
function initNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;

  // Smooth link scrolling with Lenis
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target && lenis) {
          lenis.scrollTo(target, { offset: -80, duration: 1.4 });
        }
      }
    });
  });

  // Also handle hero CTA buttons
  $$('[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      const target = document.querySelector(href);
      if (target && lenis && href !== '#') {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -80, duration: 1.4 });
      }
    });
  });
}

/* ================================================================
   8. HERO REVEAL (triggered after loader)
================================================================ */
function triggerHeroReveal() {
  // Eyebrow chars
  $$('.char-reveal').forEach((el, i) => {
    const delay = parseInt(el.getAttribute('data-delay') || 0);
    setTimeout(() => el.classList.add('visible'), 300 + delay);
  });

  // Hero title split lines
  $$('.hero-title .split-inner').forEach((el, i) => {
    setTimeout(() => el.classList.add('visible'), 500 + i * 180);
  });

  // Hero actions
  setTimeout(() => {
    const actions = document.getElementById('hero-actions');
    if (actions) actions.classList.add('visible');
  }, 1200);
}

/* ================================================================
   9. SCROLL VELOCITY DISTORTION (skew on fast scroll)
================================================================ */
let currentSkew = 0;

function updateDistortion(velocity) {
  const maxSkew = 6; // max degrees
  const targetSkew = clamp(velocity * 0.8, -maxSkew, maxSkew);
  currentSkew = lerp(currentSkew, targetSkew, 0.1);

  $$('.js-distort').forEach(el => {
    el.style.transform = `skewY(${currentSkew * 0.5}deg)`;
  });
}

/* ================================================================
   10. SCROLL-DRIVEN REVEALS (IntersectionObserver)
================================================================ */
function initRevealObserver() {
  const options = { threshold: 0.08, rootMargin: '0px 0px -40px 0px' };

  // Fade reveals
  const fadeObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = parseFloat(el.getAttribute('data-delay') || 0);
      setTimeout(() => el.classList.add('visible'), delay * 1000);
      fadeObs.unobserve(el);
    });
  }, options);

  $$('.js-reveal-fade').forEach(el => fadeObs.observe(el));

  // Scale reveals
  const scaleObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      setTimeout(() => entry.target.classList.add('visible'), 150);
      scaleObs.unobserve(entry.target);
    });
  }, options);

  $$('.js-reveal-scale').forEach(el => scaleObs.observe(el));

  // Treatment cards stagger
  const cardObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const idx = parseInt(entry.target.getAttribute('data-index') || 0);
      setTimeout(() => {
        entry.target.style.transition =
          `opacity 0.9s ${idx * 0.12}s cubic-bezier(0.16,1,0.3,1),
           transform 0.9s ${idx * 0.12}s cubic-bezier(0.16,1,0.3,1)`;
        entry.target.classList.add('visible');
      }, 80);
      cardObs.unobserve(entry.target);
    });
  }, { threshold: 0.05 });

  $$('.js-card').forEach(el => cardObs.observe(el));
}

/* ================================================================
   11. SPLIT TITLE ANIMATIONS (line by line)
================================================================ */
function initSplitTitles() {
  $$('.js-split-title').forEach(el => {
    // Wrap each <br> segment in a split line
    const rawHTML = el.innerHTML;
    const isLight = el.classList.contains('section-title--light');
    const hasEM = el.querySelector('em');

    // Parse lines from <br> tags
    const lines = el.innerHTML.split(/<br\s*\/?>/i);

    el.innerHTML = lines.map(line => {
      // Preserve <em> tags
      return `<span class="split-title-line">
        <span class="split-title-inner">${line.trim()}</span>
      </span>`;
    }).join('');

    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const lineEls = entry.target.querySelectorAll('.split-title-line');
        lineEls.forEach((line, i) => {
          line.style.transitionDelay = `${i * 0.14}s`;
          setTimeout(() => line.classList.add('visible'), i * 20);
        });
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

    obs.observe(el);
  });
}

/* ================================================================
   12. HERO PARALLAX
================================================================ */
function initHeroParallax() {
  const els = [document.getElementById('hero-img'), document.getElementById('hero-vid')];
  els.forEach(el => {
    if (!el) return;
    // Start with zoomed in, relax on load
    el.style.transform = 'scale(1.1)';
    el.style.transition = 'transform 18s ease-out';
    setTimeout(() => {
      el.style.transform = 'scale(1.0)';
    }, 200);
  });
}

function updateHeroParallax(scroll) {
  const vh = window.innerHeight;
  if (scroll < vh * 1.5) {
    const y = scroll * 0.3;
    const heroImg = document.getElementById('hero-img');
    if (heroImg) heroImg.style.transform = `scale(1) translateY(${y}px)`;
  }
}

/* ================================================================
   13. BEFORE / AFTER SLIDER
================================================================ */
function initBASlider() {
  const container = document.getElementById('ba-container');
  const afterEl   = document.getElementById('ba-after');
  const scrubber  = document.getElementById('ba-scrubber');
  if (!container || !afterEl || !scrubber) return;

  let isDragging  = false;
  let current     = 50;
  let target      = 50;
  let rafId;

  function setPct(pct) {
    target = clamp(pct, 2, 98);
  }

  function getPctFromEvent(e) {
    const rect = container.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return ((clientX - rect.left) / rect.width) * 100;
  }

  function animate() {
    current = lerp(current, target, 0.09); // silky smooth inertia
    afterEl.style.clipPath  = `inset(0 ${100 - current}% 0 0)`;
    scrubber.style.left     = current + '%';
    rafId = requestAnimationFrame(animate);
  }
  animate();

  container.addEventListener('mousedown',  e => { isDragging = true; setPct(getPctFromEvent(e)); });
  container.addEventListener('touchstart', e => { isDragging = true; setPct(getPctFromEvent(e)); }, { passive: true });

  document.addEventListener('mousemove',  e => { if (isDragging) setPct(getPctFromEvent(e)); });
  document.addEventListener('touchmove',  e => { if (isDragging) setPct(getPctFromEvent(e)); }, { passive: true });

  document.addEventListener('mouseup',  () => { isDragging = false; });
  document.addEventListener('touchend', () => { isDragging = false; });

  // Case navigation buttons
  $$('.ba-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.ba-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      // Animate divider to random new position per case
      const positions = [50, 38, 62, 44];
      const idx = parseInt(btn.getAttribute('data-case') || 0);
      target = positions[idx] || 50;
    });
  });
}

/* ================================================================
   14. CLINIC HORIZONTAL SCROLL
================================================================ */
function initClinicScroll() {
  const section  = document.querySelector('.clinic');
  const track    = document.getElementById('clinic-track');
  const progress = document.getElementById('clinic-progress');
  if (!section || !track) return;

  function updateClinic(scroll) {
    const rect      = section.getBoundingClientRect();
    const sectionH  = section.offsetHeight;
    const vh        = window.innerHeight;
    const scrolled  = -rect.top;
    const maxScroll = sectionH - vh;

    if (scrolled < 0 || scrolled > maxScroll) return;

    const pct = scrolled / maxScroll;

    // Translate track horizontally
    const trackMax = track.scrollWidth - window.innerWidth + 96; // 96px = padding
    const tx = -(pct * trackMax * 0.88);
    track.style.transform = `translateX(${tx}px)`;

    // Progress bar
    if (progress) progress.style.width = (pct * 100) + '%';

    // Subtle parallax on each slide image
    $$('.clinic-slide-img img').forEach((img, i) => {
      const slideOff = (i / 4) * 0.3;
      const relPct   = clamp(pct - slideOff, 0, 1);
      img.style.transform = `translateY(${relPct * -25}px)`;
    });
  }

  return updateClinic;
}

/* ================================================================
   15. PHILOSOPHY IMAGE PARALLAX
================================================================ */
function updatePhilParallax(scroll) {
  const section = document.querySelector('.philosophy');
  const img     = document.querySelector('#phil-img img');
  if (!section || !img) return;

  const rect   = section.getBoundingClientRect();
  const center = rect.top + rect.height / 2;
  const delta  = (window.innerHeight / 2 - center) * 0.06;
  img.style.transform = `translateY(${delta}px)`;
}

/* ================================================================
   16. ROTATING BADGE SCROLL
================================================================ */
function updateBadge(scroll) {
  const badge = document.querySelector('.rotating-badge svg');
  if (badge) {
    badge.style.transform = `rotate(${scroll * 0.04}deg)`;
  }
}

/* ================================================================
   17. SCROLL HINT FADE
================================================================ */
function updateScrollHint(scroll) {
  const hint = document.getElementById('scroll-hint');
  if (hint) hint.style.opacity = Math.max(0, 1 - scroll / 280);

  const nav = document.getElementById('nav');
  if (nav) nav.classList.toggle('scrolled', scroll > 60);
}

/* ================================================================
   MAIN SCROLL HANDLER
================================================================ */
let updateClinic;

function onScroll(scroll, velocity) {
  updateScrollHint(scroll);
  updateHeroParallax(scroll);
  updatePhilParallax(scroll);
  updateBadge(scroll);
  updateDistortion(velocity || 0);
  if (updateClinic) updateClinic(scroll);
}

/* ================================================================
   PAGE FADE IN
================================================================ */
function initPageFade() {
  document.body.style.opacity = '0';
  requestAnimationFrame(() => {
    document.body.style.transition = 'opacity 0.6s ease';
    document.body.style.opacity = '1';
  });
}

/* ================================================================
   INIT — ORDER MATTERS
================================================================ */
function init() {
  initPageFade();
  initFilmGrain();
  initLoader();

  // Wait a tick so Lenis CDN has loaded
  setTimeout(() => {
    if (window.Lenis) {
      initLenis();
    } else {
      // Fallback: use native scroll events
      window.addEventListener('scroll', () => {
        onScroll(window.scrollY, 0);
      }, { passive: true });
    }

    initCursor();
    initMagnetic();
    initFullscreenNav();
    initNav();
    initRevealObserver();
    initSplitTitles();
    initHeroParallax();
    initBASlider();
    initFAQ();
    initVideoLoop();
    updateClinic = initClinicScroll();

    // Initial onScroll call
    onScroll(window.scrollY || 0, 0);
  }, 50);
}

/* ================================================================
   FAQ ACCORDION
================================================================ */
function initFAQ() {
  $$('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      const answer = btn.nextElementSibling;

      // Close all others first
      $$('.faq-q').forEach(other => {
        other.setAttribute('aria-expanded', 'false');
        if (other.nextElementSibling) {
          other.nextElementSibling.classList.remove('open');
        }
      });

      // Toggle this one
      if (!isOpen) {
        btn.setAttribute('aria-expanded', 'true');
        answer.classList.add('open');
      }
    });
  });
}

/* ================================================================
   VIDEO LOOP — Guaranteed infinite loop
================================================================ */
function initVideoLoop() {
  const vid = document.getElementById('hero-vid');
  if (!vid) return;

  // Enforce loop via JS in case browser ignores the attribute
  vid.loop = true;

  vid.addEventListener('ended', () => {
    vid.currentTime = 0;
    vid.play().catch(() => {});
  });

  // On mobile, try to play if autoplay was blocked
  document.addEventListener('touchstart', () => {
    if (vid.paused) vid.play().catch(() => {});
  }, { once: true });
}

// Boot
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
