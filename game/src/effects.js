// Game juice: sparkle bursts where a word was spelled, confetti for 6+ letter words and cleared
// stages, floating score popups (+140 x3!) and board shake. Particles live on one full-screen
// canvas; popups are DOM text so they stay crisp. step() can be driven by hand, which is how the
// screenshot scenes freeze a burst mid-air.

const CONFETTI = ['#ffcf3f', '#ff6b4a', '#2fbf72', '#2a8fd6', '#a678ff', '#ff9ec7', '#ffffff'];

export function createEffects(canvas, popupLayer) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  let ratio = 1;
  let running = false;
  let last = 0;
  let frozen = false;

  function resize() {
    ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
  }

  function spawn(x, y, count, { colors = CONFETTI, speed = 420, size = 9, gravity = 900, life = 1.4, shape = 'rect', spread = Math.PI * 2, angle = -Math.PI / 2 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity, life, age: 0,
        size: size * (0.6 + Math.random() * 0.8), color: colors[Math.floor(Math.random() * colors.length)],
        spin: (Math.random() - 0.5) * 14, rot: Math.random() * 6, shape,
      });
    }
    if (!running && !frozen) {
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function step(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
  }

  function draw() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, (p.life - p.age) / 0.35);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const r = k % 2 === 0 ? p.size : p.size * 0.4;
          ctx.lineTo(Math.cos((k * Math.PI) / 4) * r, Math.sin((k * Math.PI) / 4) * r);
        }
        ctx.fill();
      } else ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    if (particles.length > 0 && !frozen) requestAnimationFrame(loop);
    else running = false;
  }

  return {
    resize,
    /** Golden stars where a word was spelled. */
    sparkle(x, y, count = 18) {
      spawn(x, y, count, { colors: ['#ffe066', '#fff6c2', '#ffb627', '#ffffff'], speed: 300, size: 8, gravity: 300, life: 0.8, shape: 'star' });
    },
    /** Confetti from both lower corners and the given point. */
    confetti(x, y) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      spawn(x, y, 70, { speed: 620, gravity: 700, life: 2 });
      spawn(0, h * 0.85, 30, { speed: 900, angle: -Math.PI / 3, spread: 0.7, gravity: 650, life: 2.2 });
      spawn(w, h * 0.85, 30, { speed: 900, angle: (-2 * Math.PI) / 3, spread: 0.7, gravity: 650, life: 2.2 });
    },
    popup(x, y, html, kind = '') {
      const el = document.createElement('div');
      el.className = `popup ${kind}${frozen ? ' still' : ''}`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.innerHTML = html;
      popupLayer.appendChild(el);
      if (!frozen) el.addEventListener('animationend', () => el.remove());
      return el;
    },
    shake(el, kind = 'shake') {
      el.classList.remove('shake', 'buzz');
      void el.offsetWidth;
      el.classList.add(kind);
    },
    /** Screenshot scenes: stop the clock, advance particles by `seconds`, and paint once. */
    freezeAfter(seconds) {
      frozen = true;
      for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
      draw();
    },
  };
}
