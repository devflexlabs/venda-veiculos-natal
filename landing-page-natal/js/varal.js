/* Varal de luzes: as 10 lâmpadas têm as cores e a ordem das bolinhas do logo real (data/logo-dots.json).
   - hero: o fio se estende, as lâmpadas acendem em sequência e piscam devagar (só anima quando está na tela)
   - rodapé: com a rolagem, as lâmpadas saem do fio e pousam exatamente sobre as bolinhas do logo
   - céu: luzes de Natal desfocadas (bokeh) num canvas fixo, desenhado uma vez, com paralaxe leve */
const CORES_LOGO = ['#F8544A', '#F76248', '#F8AE23', '#BBCF44', '#7ED968', '#58CD71', '#3FBC7E'];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x) => 1 - Math.pow(1 - x, 3);

function brilho(cor) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${cor},1)`); gr.addColorStop(0.32, `rgba(${cor},.42)`); gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
function ajustar(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w: r.width, h: r.height };
}
function lampada(g, b, x, y, r, acesa, tw) {
  const k = acesa * tw;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.55 * k; g.drawImage(b.sp, x - r * 5.5, y - r * 5.5, r * 11, r * 11);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.35 + 0.65 * k; g.fillStyle = b.cor;
  g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  g.globalAlpha = 0.55 * k; g.fillStyle = '#fff';
  g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, 6.283); g.fill();
  g.globalAlpha = 1;
}

/* ---------- hero ---------- */
function varalHero(cv, bolas, movimento) {
  let dim = ajustar(cv), t0 = performance.now(), visivel = true, raf = 0;
  addEventListener('resize', () => { dim = ajustar(cv); if (!movimento) quadro(performance.now() + 9e3); }, { passive: true });
  const fio = (x, t, w) => {
    const sag = Math.min(90, w * 0.13) + 4 * Math.sin(t * 0.0009);
    return 34 + sag * (1 - Math.pow((x - w / 2) / (w * 0.56), 2));
  };
  function quadro(agora) {
    const { g, w, h } = dim, t = agora - t0;
    g.clearRect(0, 0, w, h);
    const ext = movimento ? eio(cl(t / 1100)) : 1;
    g.globalAlpha = 0.5; g.strokeStyle = 'rgba(255,214,160,.75)'; g.lineWidth = 1.6; g.beginPath();
    const xf = -20 + (w + 40) * ext;
    for (let x = -20; x <= xf; x += 12) { const y = fio(x, t, w); x === -20 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke(); g.globalAlpha = 1;
    const r = w < 640 ? 6.5 : 8.5;
    bolas.forEach((b, i) => {
      const x = w * (0.07 + i * (0.86 / 9)) + 2.5 * Math.sin(t * 0.0011 + i);
      const y = fio(x, t, w) + r + 10;
      const acesa = movimento ? eo(cl((t - 250 - i * 85) / 380)) : 1;
      if (acesa <= 0) return;
      g.globalAlpha = 0.7 * acesa; g.fillStyle = '#2A2440'; g.fillRect(x - 3, y - r - 7, 6, 7); g.globalAlpha = 1;
      lampada(g, b, x, y, r, acesa, movimento ? 0.78 + 0.22 * Math.sin(t * 0.0023 + i * 1.9) : 1);
    });
  }
  const loop = (a) => { quadro(a); if (visivel) raf = requestAnimationFrame(loop); };
  if (movimento) {
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visivel) raf = requestAnimationFrame(loop);
    }).observe(cv);
  } else quadro(performance.now() + 9e3);
}

/* ---------- rodapé: do varal para o logo ---------- */
function varalRodape(cv, bolas, logo) {
  let dim = ajustar(cv), p = 0;
  addEventListener('resize', () => { dim = ajustar(cv); desenhar(); }, { passive: true });
  function desenhar() {
    const { g, w, h } = dim;
    g.clearRect(0, 0, w, h);
    const S = w / 1.6, ox = 0.3 * S, oy = 0.4 * S; // o canvas cobre o quadrado do logo com folga (ver .varal-rodape)
    const voo = eio(cl(p / 0.92)), pousou = cl((p - 0.9) / 0.1);
    const fioA = 1 - cl(p / 0.35);
    const fioY = (x) => 0.1 * h + 0.09 * h * (1 - Math.pow((x - w / 2) / (w * 0.5), 2));
    if (fioA > 0) {
      g.globalAlpha = 0.5 * fioA; g.strokeStyle = 'rgba(255,214,160,.75)'; g.lineWidth = 1.6; g.beginPath();
      for (let x = 0; x <= w; x += 12) { const y = fioY(x); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke(); g.globalAlpha = 1;
    }
    bolas.forEach((b, i) => {
      const k = cl(voo * 1.08 - i * 0.008);
      const bx = w * (0.1 + i * (0.8 / 9)), by = fioY(bx) + 16;
      const dx = ox + (b.x / 1080) * S, dy = oy + (b.y / 1080) * S, dr = (b.r / 1080) * S;
      const x = bx + (dx - bx) * k, y = by + (dy - by) * k - Math.sin(Math.PI * k) * 0.12 * h * (i % 2 ? 1 : 0.6);
      const r = 7 + (dr - 7) * k;
      g.globalAlpha = 1 - pousou;
      if (pousou < 1) lampada(g, b, x, y, r, 1, 1 - 0.4 * pousou);
      g.globalAlpha = 1;
    });
    logo.style.setProperty('--logo', pousou.toFixed(3));
  }
  desenhar();
  return { progresso(v) { if (Math.abs(v - p) < 0.002 && v !== 1) return; p = v; desenhar(); } };
}

/* ---------- céu: bokeh fixo, desenhado uma vez ---------- */
function bokeh(movimento) {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  Object.assign(cv.style, { position: 'fixed', left: '0', top: '-10vh', width: '100vw', height: '120vh', zIndex: '-1', pointerEvents: 'none', opacity: '.9' });
  document.body.prepend(cv);
  const { g, w, h } = ajustar(cv);
  let s = 2026; const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  for (let i = 0; i < 26; i++) {
    const k = rnd(), cor = k < 0.6 ? '255,190,110' : k < 0.76 ? '247,102,69' : k < 0.9 ? '99,205,113' : '187,206,68';
    const x = rnd() * w, y = rnd() * h, r = 14 + Math.pow(rnd(), 2) * 70, a = 0.06 + rnd() * 0.12;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${cor},${a * 0.7})`); gr.addColorStop(0.85, `rgba(${cor},${a})`); gr.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  if (movimento) {
    let pend = false;
    addEventListener('scroll', () => {
      if (pend) return; pend = true;
      requestAnimationFrame(() => { cv.style.transform = `translate3d(0,${(-scrollY * 0.04) % (innerHeight * 0.1)}px,0)`; pend = false; });
    }, { passive: true });
  }
}

/* ---------- confete nas cores do logo (camada fixa; só anima enquanto há papel no ar) ---------- */
let confeteCv = null, confeteDim = null, papeis = [], confeteRaf = 0;
export function confete(x, y, n = 70, { abre = 1 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confeteCv ||= document.querySelector('[data-confete]');
  if (!confeteCv) return;
  if (!confeteDim || confeteDim.w !== innerWidth) confeteDim = ajustar(confeteCv);
  const k = Math.min(1, innerWidth / 900); // no celular a rajada é menor
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4 * abre, v = (420 + Math.random() * 720) * (0.6 + 0.4 * k);
    papeis.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, w: (7 + Math.random() * 9) * (0.75 + 0.25 * k), h: 4 + Math.random() * 6,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, fl: Math.random() * 6.28, vida: 1800 + Math.random() * 900,
      t0: performance.now(), cor: CORES_LOGO[(Math.random() * CORES_LOGO.length) | 0] });
  }
  if (papeis.length > 420) papeis = papeis.slice(-420);
  if (!confeteRaf) confeteRaf = requestAnimationFrame(passoConfete);
}
function passoConfete() {
  const { g, w, h } = confeteDim, agora = performance.now();
  g.clearRect(0, 0, w, h);
  papeis = papeis.filter((p) => agora - p.t0 < p.vida);
  for (const p of papeis) {
    const s = (agora - p.t0) / 1000, dmp = (1 - Math.exp(-s * 2.6)) / 2.6;
    const x = p.x + p.vx * dmp + 24 * Math.sin(s * 5 + p.fl), y = p.y + p.vy * dmp + 210 * s * s;
    g.save(); g.translate(x, y); g.rotate(p.rot + p.vr * s); g.scale(1, Math.cos(s * 9 + p.fl));
    g.globalAlpha = Math.min(1, (p.vida - (agora - p.t0)) / 500); g.fillStyle = p.cor; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    g.restore();
  }
  confeteRaf = papeis.length ? requestAnimationFrame(passoConfete) : 0;
}

/* ---------- faíscas: quando a parte "Você" da barra enche, saltam luzes nas cores do logo ---------- */
const faiscasPorBarra = new WeakMap();
export function faiscas(barra) {
  if (faiscasPorBarra.has(barra)) return faiscasPorBarra.get(barra);
  const cv = document.createElement('canvas');
  cv.className = 'faiscas'; cv.setAttribute('aria-hidden', 'true');
  barra.appendChild(cv);
  const sps = CORES_LOGO.map((c) => brilho(hex(c).join(',')));
  let dim = null, parts = [], raf = 0;
  const trilho = barra.querySelector('.trilho');
  function passo() {
    const { g, w, h } = dim;
    g.clearRect(0, 0, w, h);
    const agora = performance.now();
    parts = parts.filter((p) => agora - p.t0 < p.vida);
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const k = (agora - p.t0) / p.vida, s = (agora - p.t0) / 1000;
      const x = p.x + p.vx * s, y = p.y + p.vy * s + 260 * s * s, r = p.r * (1 - 0.6 * k);
      g.globalAlpha = Math.min(1, 1.4 * (1 - k)); g.drawImage(p.sp, x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2);
      g.globalAlpha = 1 - k; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, Math.max(0.8, r * 0.32), 0, 6.283); g.fill();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    raf = parts.length ? requestAnimationFrame(passo) : 0;
  }
  const api = {
    // fx: posição da frente verde, de 0 a 1 ao longo do trilho; n: quantas faíscas
    emitir(fx, n = 6) {
      if (!dim || dim.w < 10) dim = ajustar(cv);
      const rc = cv.getBoundingClientRect(), rt = trilho.getBoundingClientRect();
      const x0 = rt.left - rc.left + fx * rt.width, y0 = rt.top - rc.top + rt.height / 2;
      for (let i = 0; i < n; i++) {
        const esc = Math.min(1, rt.width / 700); // no celular as faíscas abrem menos e não cobrem a legenda
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = (90 + Math.random() * 240) * (0.55 + 0.45 * esc);
        parts.push({ x: x0 + (Math.random() - 0.5) * 8, y: y0 + (Math.random() - 0.5) * rt.height * 0.6, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
          r: 4 + Math.random() * 6, vida: 900 + Math.random() * 900, t0: performance.now(), sp: sps[(Math.random() * sps.length) | 0] });
      }
      if (parts.length > 160) parts = parts.slice(-160);
      if (!raf) raf = requestAnimationFrame(passo);
    },
  };
  addEventListener('resize', () => { dim = null; }, { passive: true });
  faiscasPorBarra.set(barra, api);
  return api;
}

export async function iniciarVarais({ movimento }) {
  let dots;
  try { dots = (await (await fetch('/data/logo-dots.json')).json()).bolinhas; }
  catch { dots = ['#F8544A', '#F85A49', '#F76248', '#F77441', '#F8AE23', '#BBCF44', '#7ED968', '#58CD71', '#49C478', '#3FBC7E'].map((cor, i) => ({ cor, x: 110 + i * 90, y: 450, r: 25 })); }
  const bolas = dots.map((d) => ({ ...d, sp: brilho(hex(d.cor).join(',')) }));
  bokeh(movimento);
  const hero = document.querySelector('[data-varal="hero"]');
  if (hero) varalHero(hero, bolas, movimento);
  // varais curtos que voltam no meio da história (mesmo desenho do topo, mais baixos)
  document.querySelectorAll('[data-varal="cena"]').forEach((cv) => varalHero(cv, bolas, movimento));
  const rod = document.querySelector('[data-varal="rodape"]'), logo = document.querySelector('[data-rodape]');
  const rodape = rod && logo ? varalRodape(rod, bolas, logo) : null;
  if (rodape && !movimento) rodape.progresso(1);
  return { rodape };
}
