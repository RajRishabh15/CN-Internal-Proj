// 3D depth parallax, interactive card/scroll tilt, and 3D sakura/ember canvas engine.
const Effects3D = (() => {
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let scrollY = 0;
  let rafId = null;

  // --- 1. Pointer + Scroll 3D Scene Parallax ---
  function updateSceneVars() {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;

    const stage = document.querySelector('.hero-stage');
    if (stage) {
      stage.style.setProperty('--px', curX.toFixed(4));
      stage.style.setProperty('--py', curY.toFixed(4));
      const rect = stage.getBoundingClientRect();
      const progress = Math.min(1.5, Math.max(0, -rect.top / Math.max(1, rect.height)));
      stage.style.setProperty('--scroll', progress.toFixed(4));
    }

    rafId = requestAnimationFrame(updateSceneVars);
  }

  function initParallax() {
    if (reducedMotion()) return;

    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
    });

    window.addEventListener('scroll', () => {
      scrollY = window.scrollY;
    }, { passive: true });

    if (!rafId) updateSceneVars();
  }

  // --- 2. 3D Tilt & Specular Glare for Scrolls and Cards ---
  function attachTilt(el, maxTilt = 7) {
    if (reducedMotion() || el.dataset.tiltBound) return;
    el.dataset.tiltBound = '1';

    let frame = null;
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * maxTilt;
      const ry = (x - 0.5) * maxTilt;

      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
        el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
        el.classList.add('is-tilting');
      });
    });

    el.addEventListener('pointerleave', () => {
      if (frame) cancelAnimationFrame(frame);
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.classList.remove('is-tilting');
    });
  }

  function refreshView() {
    if (reducedMotion()) return;
    document.querySelectorAll('.scroll').forEach(el => attachTilt(el, 5.5));
    document.querySelectorAll('.trial-card').forEach(el => attachTilt(el, 8));
    document.querySelectorAll('.podium-card').forEach(el => attachTilt(el, 7));
    document.querySelectorAll('.ninja-guide').forEach(el => attachTilt(el, 6));
  }

  // --- 3. 3D Projected Sakura Petals & Golden Embers ---
  function initParticles() {
    const canvas = document.getElementById('sakura-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const PETAL_COUNT = width < 700 ? 28 : 54;
    const EMBER_COUNT = width < 700 ? 12 : 20;

    const petals = Array.from({ length: PETAL_COUNT }, () => makePetal(true));
    const embers = Array.from({ length: EMBER_COUNT }, () => makeEmber(true));

    function makePetal(randomY = false) {
      const z = 0.25 + Math.random() * 0.95; // 3D depth factor
      return {
        x: Math.random() * (width + 120) - 60,
        y: randomY ? Math.random() * height : -30 - Math.random() * 80,
        z,
        size: (5 + Math.random() * 7) * z,
        vx: (0.25 + Math.random() * 0.55) * z,
        vy: (0.55 + Math.random() * 0.9) * z,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 0.03,
        vry: (Math.random() - 0.5) * 0.04,
        vrz: (Math.random() - 0.5) * 0.025,
        swayPhase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.3 ? 'rgba(255, 196, 224,' : 'rgba(238, 166, 232,'
      };
    }

    function makeEmber(randomY = false) {
      const z = 0.3 + Math.random() * 0.9;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : height + 20 + Math.random() * 60,
        z,
        r: (1.1 + Math.random() * 2.1) * z,
        vy: -(0.35 + Math.random() * 0.65) * z,
        vx: (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2
      };
    }

    function drawPetal(p, t) {
      const sway = Math.sin(t * 0.0012 + p.swayPhase) * 0.6;
      p.x += p.vx + sway + curX * 0.35 * p.z;
      p.y += p.vy;
      p.rx += p.vrx;
      p.ry += p.vry;
      p.rz += p.vrz;

      if (p.y > height + 40 || p.x > width + 80 || p.x < -80) {
        Object.assign(p, makePetal(false));
        if (Math.random() < 0.35) p.x = Math.random() * width * 0.7;
      }

      const scaleX = Math.cos(p.rx);
      const scaleY = Math.sin(p.ry) * 0.35 + 0.65;
      const alpha = Math.min(0.85, 0.25 + p.z * 0.5) * (0.65 + 0.35 * Math.abs(scaleX));

      const span = height + 80;
      const drawY = ((p.y - scrollY * 0.08 * p.z) % span + span) % span - 40;

      ctx.save();
      ctx.translate(p.x, drawY);
      ctx.rotate(p.rz);
      ctx.scale(scaleX, scaleY);

      ctx.beginPath();
      const s = p.size;
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.8, s * 0.6, 0, s);
      ctx.bezierCurveTo(-s * 0.8, s * 0.6, -s * 0.9, -s * 0.6, 0, -s);
      ctx.fillStyle = `${p.hue}${alpha.toFixed(2)})`;
      ctx.fill();
      ctx.restore();
    }

    function drawEmber(e, t) {
      e.y += e.vy;
      e.x += e.vx + Math.sin(t * 0.002 + e.phase) * 0.25;
      if (e.y < -20) Object.assign(e, makeEmber(false));

      const pulse = 0.45 + 0.55 * Math.sin(t * 0.004 + e.phase);
      const alpha = (0.18 + e.z * 0.32) * pulse;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(248, 186, 212, ${alpha.toFixed(2)})`;
      ctx.fill();
    }

    function frame(t) {
      ctx.clearRect(0, 0, width, height);
      for (const e of embers) drawEmber(e, t);
      for (const p of petals) drawPetal(p, t);
      if (!reducedMotion()) requestAnimationFrame(frame);
    }

    if (reducedMotion()) {
      frame(0);
    } else {
      requestAnimationFrame(frame);
    }
  }

  function init() {
    initParallax();
    initParticles();
    refreshView();
  }

  return { init, refreshView };
})();
