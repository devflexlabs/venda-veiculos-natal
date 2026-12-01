/* LP v2 · Campanha de Natal "venda do veículo para quitação" · Grupo FLEX
   - parâmetros vêm de /api/config (editáveis no /admin); se a API falhar, valem os padrões abaixo
   - nada do que a pessoa digita sai do navegador, a não ser na mensagem do WhatsApp que ela mesma envia
   - só eventos anônimos vão para /api/evento
   Módulos: varal.js (luzes), historia.js (cenas da rolagem), simulador.js + fipe.js (simulação) */
import { iniciarVarais } from './varal.js';
import { iniciarHistoria } from './historia.js';
import { iniciarSimulador } from './simulador.js';

const PADRAO = {
  ano_minimo: 2012, km_maximo: 180000, data_limite: '2026-12-31T23:59:59-03:00',
  whatsapp_numero: '5551999999999', numero_provisorio: true,
  msg_encaixa: 'VEÍCULO – {modelo} {ano}, {km}',
  msg_duvida: 'Oi! Vi a campanha de Natal da venda do veículo e tenho uma dúvida.',
  faixa_urgencia: 'Campanha de Natal · até 31/12',
  faq_quem_compra: 'A FLEX conecta você a compradores interessados no seu modelo. Quem compra faz uma proposta, e você só segue se o valor fizer sentido para você.',
  faq_venda_nao_cobre: 'Antes de qualquer passo, você recebe a proposta com todos os números: o valor da venda e o valor da quitação negociada. Se a conta não fechar, você não é obrigado a seguir, e um consultor mostra outros caminhos para o seu contrato.',
  faq_tempo: 'Depende do banco e de encontrar o comprador certo. O consultor te passa a previsão assim que a simulação fica pronta.',
  sim_ativo: true, fipe_venda_min: 85, fipe_venda_max: 95, desconto_max: 30,
  aviso_estimativa: 'É uma estimativa. O valor real depende da proposta do comprador e da negociação com o banco.',
  negociapoa_ativo: false, lojista_aderente: '',
};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const movimento = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const revisao = params.get('revisao') === '1';

/* ---------- eventos anônimos (sem dado pessoal, sem dado do carro) ---------- */
const enviados = new Set();
export function evento(tipo, { umaVez = false } = {}) {
  if (umaVez && enviados.has(tipo)) return;
  enviados.add(tipo);
  try {
    fetch('/api/evento', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tipo }), keepalive: true }).catch(() => {});
  } catch { /* sem servidor: tudo bem */ }
}

/* ---------- configuração ---------- */
async function carregarConfig() {
  try {
    const r = await fetch('/api/config', { headers: { accept: 'application/json' } });
    if (r.ok) return { ...PADRAO, ...(await r.json()) };
  } catch { /* vale o padrão */ }
  return { ...PADRAO };
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function aplicarConfig(cfg) {
  for (const el of $$('[data-cfg]')) {
    const v = cfg[el.dataset.cfg];
    if (typeof v === 'string' && v) el.textContent = v;
  }
  const fim = new Date(cfg.data_limite);
  if (!Number.isNaN(+fim)) {
    const partes = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'numeric' }).formatToParts(fim).map((p) => [p.type, p.value]));
    for (const el of $$('[data-data-fim]')) el.textContent = `${partes.day} de ${MESES[+partes.month - 1]}`;
    for (const el of $$('[data-dia-fim]')) el.textContent = partes.day;
  }
  const neg = $('[data-negocia]');
  if (neg) neg.hidden = !(cfg.negociapoa_ativo && cfg.lojista_aderente);
  if (revisao) document.documentElement.classList.add('revisao');
}
function contagem(cfg) {
  const fim = Date.parse(cfg.data_limite);
  const atualizar = () => {
    const ms = fim - Date.now();
    const dias = Math.ceil(ms / 86400e3);
    const txt = ms <= 0 ? 'Campanha encerrada' : dias <= 1 ? 'Último dia' : `Faltam ${dias} dias`;
    for (const el of $$('[data-contagem]')) el.textContent = txt;
  };
  atualizar();
  setInterval(atualizar, 60e3);
}

/* ---------- palavras cinéticas: divide em palavras dentro de máscaras ---------- */
function dividir(el) {
  const andar = (no) => {
    for (const filho of [...no.childNodes]) {
      if (filho.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const tok of filho.textContent.split(/(\s+)/)) {
          if (!tok) continue;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); continue; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = tok; w.appendChild(i);
          frag.appendChild(w);
        }
        filho.replaceWith(frag);
      } else if (filho.nodeType === 1 && !filho.classList.contains('no')) andar(filho);
    }
  };
  andar(el);
}

/* ---------- grão de filme (gerado aqui: nada de imagem externa) ---------- */
function grao() {
  const c = document.createElement('canvas'); c.width = c.height = 140;
  const g = c.getContext('2d'), im = g.createImageData(140, 140);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  document.body.style.setProperty('--grao', `url(${c.toDataURL('image/png')})`);
}

/* ---------- filme do hero: toca mudo quando visível; "Ouvir o Ignácio" liga o som do começo ---------- */
function filme() {
  const v = $('[data-filme]'), b = $('[data-som]');
  if (!v || !b) return;
  let comSom = false;
  if (movimento) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else if (!comSom) v.pause();
    }, { threshold: 0.35 }).observe(v);
  }
  b.addEventListener('click', () => {
    comSom = !comSom;
    v.muted = !comSom;
    b.setAttribute('aria-pressed', String(comSom));
    $('span', b).innerHTML = comSom ? 'Som<span class="longo"> ligado</span>' : 'Ouvir<span class="longo"> o Ignácio</span>';
    $('use', b).setAttribute('href', comSom ? '#i-som' : '#i-som');
    if (comSom) { v.currentTime = 0; v.play().catch(() => {}); evento('video_som', { umaVez: true }); }
  });
}

/* ---------- a frase na voz do Ignácio, com a forma de onda real ---------- */
async function voz() {
  const b = $('[data-onda]'), a = $('[data-onda-audio]'), barras = $('[data-onda-barras]');
  if (!b || !a || !barras) return;
  try {
    const d = await (await fetch('/data/onda-verde.json')).json();
    barras.innerHTML = d.barras.map((h) => `<i style="--h:${h}"></i>`).join('');
  } catch { barras.innerHTML = Array.from({ length: 48 }, (_, i) => `<i style="--h:${0.3 + 0.5 * Math.abs(Math.sin(i * 0.7))}"></i>`).join(''); }
  const is = () => $$('i', barras);
  b.addEventListener('click', () => {
    if (a.paused) { a.currentTime = 0; a.play().catch(() => {}); } else a.pause();
  });
  a.addEventListener('play', () => { b.setAttribute('aria-pressed', 'true'); $('use', b).setAttribute('href', '#i-pausa'); });
  const parar = () => { b.setAttribute('aria-pressed', 'false'); $('use', b).setAttribute('href', '#i-play'); };
  a.addEventListener('pause', parar);
  a.addEventListener('ended', () => { parar(); is().forEach((i) => i.classList.remove('tocou')); });
  a.addEventListener('timeupdate', () => {
    const k = a.duration ? a.currentTime / a.duration : 0, lista = is();
    lista.forEach((i, n) => i.classList.toggle('tocou', n / lista.length <= k));
  });
  const r = $('[data-retrato]');
  if (r) { r.addEventListener('error', () => r.remove()); if (r.complete && !r.naturalWidth) r.remove(); }
}

/* ---------- topo e cliques ---------- */
function interface_() {
  const topo = $('.topo');
  const rolar = () => topo.classList.toggle('rolou', scrollY > 40);
  addEventListener('scroll', rolar, { passive: true }); rolar();

  for (const a of $$('[data-evento]')) a.addEventListener('click', () => evento(a.dataset.evento));
}

/* ---------- início ---------- */
(async function iniciar() {
  const kins = $$('.kin');
  kins.forEach(dividir);
  grao();
  interface_();
  filme();
  voz();
  const cfg = await carregarConfig();
  aplicarConfig(cfg);
  contagem(cfg);
  evento('visita');
  const pronto = await Promise.allSettled([iniciarVarais({ movimento }), iniciarSimulador({ cfg, evento, movimento })]);
  const varais = pronto[0].status === 'fulfilled' ? pronto[0].value : null;
  iniciarHistoria({ movimento, varais, kins });
})();
