/* ===== LANDING PAGE — landing.js ===== */
'use strict';

// ── INIT ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildStars();
  startLightning();
  startTypewriter();
  startScrollReveal();
  startCounterObserver();
  navScrollEffect();
  smoothNavLinks();
  document.getElementById('l-year').textContent = '© ' + new Date().getFullYear();
});

// ── STAR FIELD ────────────────────────────────────────────────────────────
function buildStars() {
  const canvas = document.getElementById('l-stars');
  const ctx    = canvas.getContext('2d');
  let stars = [], W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  function init() {
    stars = Array.from({ length: 320 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.6 + 0.15,
      a: Math.random() * 0.85 + 0.15,
      speed: Math.random() * 0.25 + 0.04,
      tw: Math.random() * Math.PI * 2
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.tw += 0.016;
      const a = s.a * (0.55 + 0.45 * Math.sin(s.tw));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fill();
      s.y += s.speed * 0.1;
      if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
    });
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize', () => { resize(); init(); });
  resize(); init(); draw();
}

// ── LIGHTNING ─────────────────────────────────────────────────────────────
function startLightning() {
  const svg  = document.getElementById('l-bolt-svg');
  const main = document.getElementById('l-bolt-main');
  const br1  = document.getElementById('l-bolt-br1');

  // Possible zones: left edge, left-center, center, right-center, right edge
  const zones = [
    { left: '2%'  }, { left: '15%' }, { left: '30%' },
    { left: '48%' }, { left: '60%' }, { left: '72%' },
    { left: '82%' }, { left: '90%' }
  ];
  let lastZoneIdx = -1;

  function bolt(x0, y0, x1, y1, jag) {
    const pts = [[x0, y0]];
    const steps = 14 + Math.floor(Math.random() * 10);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      pts.push([
        x0 + (x1 - x0) * t + (Math.random() - .5) * jag,
        y0 + (y1 - y0) * t + (Math.random() - .5) * (jag * .25)
      ]);
    }
    pts.push([x1, y1]);
    return 'M ' + pts.map(p => p.join(',')).join(' L ');
  }

  function flash() {
    // Pick a random zone, avoiding repeating the same one twice
    let idx;
    do { idx = Math.floor(Math.random() * zones.length); } while (idx === lastZoneIdx);
    lastZoneIdx = idx;

    // Randomize position, width & glow intensity
    const zone    = zones[idx];
    const width   = 280 + Math.floor(Math.random() * 200);   // 280–480px wide
    const glowSz  = 8  + Math.floor(Math.random() * 12);     // glow blur 8–20px
    svg.style.left  = zone.left;
    svg.style.right = 'auto';
    svg.style.width = width + 'px';
    svg.style.filter = `drop-shadow(0 0 ${glowSz}px #c084fc) drop-shadow(0 0 ${glowSz*2}px #7c3aed)`;

    // Build jagged bolt paths
    const cx = 80 + Math.random() * (width - 160);
    main.setAttribute('d', bolt(cx, 0, cx + (Math.random() - .5) * 110, 900, 45 + Math.random() * 30));
    const bx = cx + (Math.random() - .5) * 60;
    const by = 180 + Math.random() * 380;
    br1.setAttribute('d',  bolt(bx, by, bx + (Math.random() - .5) * 90, by + 180 + Math.random() * 220, 25 + Math.random() * 20));

    // Flash sequence — vary peak brightness per strike
    const peak = (0.7 + Math.random() * 0.3).toFixed(2);
    svg.style.opacity = peak;
    setTimeout(() => svg.style.opacity = '0.08', 55);
    setTimeout(() => svg.style.opacity = peak,   95);
    setTimeout(() => svg.style.opacity = '0.04', 175);
    setTimeout(() => svg.style.opacity = (parseFloat(peak) * 0.7).toFixed(2), 215);
    setTimeout(() => svg.style.opacity = '0',    370);

    // Schedule next flash — vary interval
    setTimeout(flash, 1800 + Math.random() * 4500);
  }
  setTimeout(flash, 800);
}

// ── TYPEWRITER ────────────────────────────────────────────────────────────
function startTypewriter() {
  const words = ['Cosmos', 'Deadlines', 'Priorities', 'Productivity', 'Goals', 'Universe'];
  const el    = document.getElementById('typewriter-word');
  if (!el) return;
  let wi = 0, ci = 0, deleting = false;

  function tick() {
    const word = words[wi];
    if (!deleting) {
      el.textContent = word.slice(0, ++ci);
      if (ci === word.length) { deleting = true; setTimeout(tick, 1800); return; }
    } else {
      el.textContent = word.slice(0, --ci);
      if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; setTimeout(tick, 300); return; }
    }
    setTimeout(tick, deleting ? 55 : 90);
  }
  setTimeout(tick, 600);
}

// ── SCROLL REVEAL ─────────────────────────────────────────────────────────
function startScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        // Stagger children of same parent
        const siblings = [...e.target.parentElement.querySelectorAll('.reveal:not(.visible)')];
        const idx = siblings.indexOf(e.target);
        setTimeout(() => e.target.classList.add('visible'), idx * 80);
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => obs.observe(el));
}

// ── COUNTER ANIMATION ─────────────────────────────────────────────────────
function startCounterObserver() {
  const metrics = document.querySelectorAll('.metric-num[data-target]');
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        animateCounter(e.target);
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });
  metrics.forEach(m => obs.observe(m));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  if (target === 0) { el.textContent = '0'; return; }
  const duration = 1600;
  const step     = 16;
  const steps    = duration / step;
  let current    = 0;
  const inc      = target / steps;
  const timer = setInterval(() => {
    current += inc;
    if (current >= target) { el.textContent = target; clearInterval(timer); return; }
    el.textContent = Math.floor(current);
  }, step);
}

// ── NAV SCROLL EFFECT ─────────────────────────────────────────────────────
function navScrollEffect() {
  const nav = document.getElementById('l-nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

// ── SMOOTH ANCHOR SCROLL ──────────────────────────────────────────────────
function smoothNavLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}
