/* Simulador "Veja quanto sobra pra você".
   Carro (FIPE) + quilometragem + quanto falta pagar → faixa estimada de sobra, com as premissas do painel:
     a partir de  = venda mínima (fipe_venda_min% da FIPE) − saldo                (sem desconto)
     pode chegar a = venda máxima (fipe_venda_max% da FIPE) − saldo × (1 − desconto_max%)
   Linha de corte (ano mínimo, km máxima) e prazo vêm do painel. Nada sai do navegador: o resultado só
   vai na mensagem do WhatsApp que a própria pessoa envia. */
import * as FIPE from './fipe.js';
import { faiscas, confete } from './varal.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const digitos = (s) => Number(String(s || '').replace(/\D/g, '')) || 0;
const sem = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const arred = (n) => Math.round(n / 100) * 100;
const POPULARES = ['GM - Chevrolet', 'VW - VolksWagen', 'Fiat', 'Ford', 'Renault', 'Hyundai', 'Toyota', 'Honda', 'Jeep', 'Nissan', 'Peugeot', 'Citroën', 'Mitsubishi', 'Kia Motors', 'BYD', 'Caoa Chery'];
const ANO_ZERO = 32000; // a FIPE usa 32000 para "zero km"

/* ---------- combobox acessível (lista filtrável) ---------- */
function combo(raiz, { aoEscolher }) {
  const input = $('input', raiz), lista = $('ul', raiz);
  let itens = [], ordem = null, ativo = -1, visiveis = [];
  const fechar = () => { lista.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); ativo = -1; };
  const marcar = (i) => {
    $$('li', lista).forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
    ativo = i;
    const li = $$('li', lista)[i];
    if (li) { input.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
  };
  function abrir() {
    const q = sem(input.value.trim());
    let base = itens;
    if (!q && ordem) base = [...itens].sort(ordem);
    visiveis = (q ? base.filter((x) => sem(x.nome).includes(q)) : base).slice(0, 80);
    lista.innerHTML = visiveis.length
      ? visiveis.map((x, i) => `<li role="option" id="${lista.id}-${i}" aria-selected="false">${x.nome.replace(/[<>&]/g, '')}</li>`).join('')
      : '<li class="vazio" role="option" aria-disabled="true">Nada encontrado. Tente outro nome.</li>';
    lista.hidden = false; input.setAttribute('aria-expanded', 'true'); ativo = -1;
  }
  const escolher = (i) => { const x = visiveis[i]; if (!x) return; input.value = x.nome; input.removeAttribute('aria-invalid'); fechar(); aoEscolher(x); };
  input.addEventListener('focus', abrir);
  input.addEventListener('input', () => { abrir(); aoEscolher(null); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (lista.hidden) abrir(); marcar(Math.min(visiveis.length - 1, ativo + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(0, ativo - 1)); }
    else if (e.key === 'Enter') { if (!lista.hidden && ativo >= 0) { e.preventDefault(); escolher(ativo); } }
    else if (e.key === 'Escape') fechar();
  });
  lista.addEventListener('mousedown', (e) => e.preventDefault()); // não perde o foco antes do clique
  lista.addEventListener('click', (e) => { const li = e.target.closest('li[id]'); if (li) escolher($$('li', lista).indexOf(li)); });
  input.addEventListener('blur', () => setTimeout(fechar, 120));
  return {
    carregar(lista_, { ordenar = null, placeholder = '' } = {}) { itens = lista_; ordem = ordenar; input.disabled = false; input.placeholder = placeholder; },
    limpar(placeholder) { itens = []; input.value = ''; input.disabled = true; input.placeholder = placeholder; fechar(); },
    erro(msg) { input.disabled = false; input.placeholder = msg; },
  };
}

/* ---------- campos de dinheiro e km com máscara ---------- */
function mascara(input, tipo) {
  input.addEventListener('input', () => {
    const n = digitos(input.value);
    input.value = !n ? '' : tipo === 'brl' ? brl(n) : tipo === 'km' ? n.toLocaleString('pt-BR') : String(n);
  });
}

/* ---------- contagem animada dos valores ---------- */
function contar(el, de, para) {
  const t0 = performance.now(), dur = 900;
  cancelAnimationFrame(el._raf);
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
    el.textContent = brl(arred(de + (para - de) * e));
    if (k < 1) el._raf = requestAnimationFrame(passo);
  };
  el._raf = requestAnimationFrame(passo);
}

export async function iniciarSimulador({ cfg, evento, movimento }) {
  const form = $('[data-sim]');
  if (!form) return;
  const res = $('[data-resultado]', form);
  const estados = Object.fromEntries($$('[data-res]', res).map((el) => [el.dataset.res, el]));
  const whats = $('[data-whats]', form), duvida = $('[data-duvida]', form);
  const fipeBox = $('[data-fipe]', form), manual = $('[data-manual]', form);
  const selAno = $('#f-ano'), inKm = $('#f-km'), inValor = $('#f-valor'), inAnoManual = $('#f-ano-manual');
  const inSaldo = $('#f-saldo'), inParcela = $('#f-parcela'), inFaltam = $('#f-faltam');
  const blocoDivida = $('[data-bloco-divida]', form);
  [inSaldo, inParcela, inValor].forEach((i) => mascara(i, 'brl'));
  mascara(inKm, 'km'); mascara(inFaltam, 'int'); mascara(inAnoManual, 'int');
  if (!cfg.sim_ativo) blocoDivida.hidden = true;

  const wa = (msg) => `https://wa.me/${cfg.whatsapp_numero}?text=${encodeURIComponent(msg)}`;
  duvida.href = wa(cfg.msg_duvida);
  duvida.addEventListener('click', () => evento('clique_duvida'));
  whats.addEventListener('click', (e) => { if (whats.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; } evento('clique_whatsapp'); });
  form.addEventListener('submit', (e) => e.preventDefault());

  const st = { marca: null, modelo: null, ano: null, anoNum: null, fipe: null, mes: '', ultimo: '' };
  const encerrada = () => Date.now() > Date.parse(cfg.data_limite);

  const cMarca = combo($('[data-combo="marca"]', form), {
    aoEscolher: async (x) => {
      st.marca = x; st.modelo = null; limparAno(); cModelo.limpar(x ? 'Carregando modelos…' : 'Escolha a marca primeiro');
      if (!x) return calcular();
      try { cModelo.carregar((await FIPE.modelos(x.codigo)).map((m) => ({ codigo: m.codigo, nome: m.nome })), { placeholder: 'Digite o modelo' }); }
      catch { falhouFipe(); cModelo.erro('Digite o modelo'); }
      calcular();
    },
  });
  const cModelo = combo($('[data-combo="modelo"]', form), {
    aoEscolher: async (x) => {
      st.modelo = x; limparAno();
      if (!x) return calcular();
      selAno.innerHTML = '<option value="">Carregando anos…</option>';
      try {
        const as = await FIPE.anos(st.marca.codigo, x.codigo);
        selAno.innerHTML = '<option value="">Escolha o ano</option>' + as.map((a) => {
          const n = parseInt(a.codigo, 10);
          return `<option value="${a.codigo}">${n >= ANO_ZERO ? 'Zero km' : a.nome.replace(/[<>&]/g, '')}</option>`;
        }).join('');
        selAno.disabled = false;
      } catch { falhouFipe(); selAno.innerHTML = '<option value="">Ano indisponível</option>'; }
      calcular();
    },
  });
  function limparAno() {
    st.ano = null; st.anoNum = null; st.fipe = null;
    selAno.innerHTML = '<option value="">Escolha o modelo</option>'; selAno.disabled = true;
    fipeBox.hidden = true;
  }
  function falhouFipe() { manual.hidden = false; evento('fipe_falhou', { umaVez: true }); }

  selAno.addEventListener('change', async () => {
    const cod = selAno.value; st.ano = cod || null; st.fipe = null;
    st.anoNum = cod ? Math.min(parseInt(cod, 10), new Date().getFullYear() + 1) : null;
    if (!cod) { fipeBox.hidden = true; return calcular(); }
    fipeBox.hidden = false; fipeBox.classList.add('carregando');
    $('[data-fipe-valor]', fipeBox).textContent = '…'; $('[data-fipe-mes]', fipeBox).textContent = '';
    try {
      const v = await FIPE.valor(st.marca.codigo, st.modelo.codigo, cod);
      if (selAno.value !== cod) return;
      st.fipe = v.valor; st.mes = v.mes;
      $('[data-fipe-valor]', fipeBox).textContent = brl(v.valor);
      $('[data-fipe-mes]', fipeBox).textContent = v.mes ? `· ${v.mes}` : '';
      manual.hidden = true;
    } catch { fipeBox.hidden = true; falhouFipe(); }
    fipeBox.classList.remove('carregando');
    calcular();
  });

  // modo da dívida: saldo ou parcelas
  $$('input[name="modo"]', form).forEach((r) => r.addEventListener('change', () => {
    const modo = $('input[name="modo"]:checked', form).value;
    $$('[data-modo]', form).forEach((el) => (el.hidden = el.dataset.modo !== modo));
    calcular();
  }));
  let espera = 0;
  [inKm, inSaldo, inParcela, inFaltam, inValor, inAnoManual].forEach((i) => i.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(calcular, 280); }));

  try {
    const ms = await FIPE.marcas();
    const rank = (x) => { const i = POPULARES.indexOf(x.nome); return i < 0 ? 999 : i; };
    cMarca.carregar(ms.map((m) => ({ codigo: m.codigo, nome: m.nome })), { ordenar: (a, b) => rank(a) - rank(b) || a.nome.localeCompare(b.nome), placeholder: 'Digite a marca, ex.: Fiat' });
  } catch { cMarca.erro('Digite a marca'); falhouFipe(); }

  const laco = $('[data-laco]', form);
  let presenteAberto = false;
  function mostrar(qual) {
    for (const [k, el] of Object.entries(estados)) el.hidden = k !== qual;
    res.classList.toggle('presente', qual === 'ok');
    // a sobra positiva vira presente: o laço pousa no cartão e sai confete (uma vez por resultado novo)
    if (qual === 'ok' && !presenteAberto && movimento) {
      presenteAberto = true;
      setTimeout(() => { const r = (laco || res).getBoundingClientRect(); confete(r.left + r.width / 2, r.top + r.height / 2, 60); }, 350);
    }
    if (qual !== 'ok') presenteAberto = false;
  }
  function divida() {
    const modo = $('input[name="modo"]:checked', form).value;
    return modo === 'saldo' ? digitos(inSaldo.value) : digitos(inParcela.value) * digitos(inFaltam.value);
  }
  function nomeCarro() {
    const marca = st.marca ? st.marca.nome.replace(/^(GM|VW) - /, '') : $('#f-marca').value.trim();
    return [marca, st.modelo ? st.modelo.nome : $('#f-modelo').value.trim()].filter(Boolean).join(' ');
  }
  function mensagem(extra = '') {
    const km = digitos(inKm.value);
    const base = cfg.msg_encaixa
      .replace(/\{modelo\}/g, nomeCarro() || 'meu carro')
      .replace(/\{ano\}/g, st.anoNum ? (st.anoNum >= new Date().getFullYear() + 1 && String(st.ano).startsWith('32000') ? 'zero km' : String(st.anoNum)) : '')
      .replace(/\{km\}/g, km ? `${Math.round(km / 1000).toLocaleString('pt-BR')} mil km` : '')
      .replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();
    return base + extra;
  }
  function habilitar(ok, msg) {
    whats.setAttribute('aria-disabled', String(!ok));
    whats.href = ok ? wa(msg) : '#';
  }
  const barraSim = $('[data-barra-sim]', form);
  let ultimaFaixa = [0, 0];

  function calcular() {
    if (encerrada()) { mostrar('encerrada'); habilitar(true, cfg.msg_duvida); return; }
    const km = digitos(inKm.value);
    const modoManual = !manual.hidden && !st.fipe;
    if (modoManual) { const a = digitos(inAnoManual.value); st.anoNum = a >= 1980 && a <= new Date().getFullYear() + 1 ? a : null; }
    const valorCarro = st.fipe || digitos(inValor.value);
    const temCarro = modoManual ? !!(st.anoNum && valorCarro) : !!(st.modelo && st.anoNum);

    // linha de corte: decide assim que ano e km existem
    if (st.anoNum && km) {
      const motivos = [];
      if (st.anoNum < cfg.ano_minimo) motivos.push(`a campanha vale para carros a partir de ${cfg.ano_minimo}`);
      if (km > cfg.km_maximo) motivos.push(`a campanha vale até ${cfg.km_maximo.toLocaleString('pt-BR')} km`);
      if (motivos.length) {
        $('[data-fora-motivo]', res).textContent = `Por enquanto, ${motivos.join(' e ')}.`;
        mostrar('fora'); habilitar(false); evento('fora_corte', { umaVez: true }); return;
      }
    }
    if (!temCarro || !km) { mostrar('vazio'); habilitar(false); return; }

    if (!cfg.sim_ativo) { mostrar('qualifica'); habilitar(true, mensagem()); return; }

    const d = divida();
    if (!valorCarro || !d) { mostrar('vazio'); habilitar(true, mensagem()); return; }

    const vMin = valorCarro * cfg.fipe_venda_min / 100, vMax = valorCarro * cfg.fipe_venda_max / 100;
    const desc = cfg.desconto_max / 100;
    const sMin = vMin - d, sMax = vMax - d * (1 - desc);
    const chave = [st.ano, km, d, valorCarro].join('|');
    if (chave !== st.ultimo) { st.ultimo = chave; evento('simulou'); }

    if (sMax <= 0) {
      mostrar('negativo'); evento('sobra_negativa', { umaVez: true });
      habilitar(true, mensagem('\nFiz a simulação: pela tabela, a venda não cobre a dívida toda. Quero ver como fica com o desconto.'));
      return;
    }
    mostrar('ok'); evento('sobra_positiva', { umaVez: true });
    const elMin = $('[data-res-min]', res), elMax = $('[data-res-max]', res), de = $('.de', res), ate = $('.ate', res);
    const min = Math.max(0, arred(sMin)), max = arred(sMax);
    if (min <= 0) {
      de.firstChild.textContent = 'com o desconto, pode chegar a ';
      ate.hidden = true;
      movimento ? contar(elMin, ultimaFaixa[1], max) : (elMin.textContent = brl(max));
    } else {
      de.firstChild.textContent = 'a partir de ';
      ate.hidden = false;
      if (movimento) { contar(elMin, ultimaFaixa[0], min); contar(elMax, ultimaFaixa[1], max); }
      else { elMin.textContent = brl(min); elMax.textContent = brl(max); }
    }
    ultimaFaixa = [min, max];
    // a barra: cenário "pode chegar a" (venda máxima, quitação com desconto)
    const banco = d * (1 - desc), pb = Math.max(0.08, Math.min(0.92, banco / vMax));
    barraSim.style.setProperty('--pb', pb.toFixed(3));
    if (movimento && window.gsap) {
      window.gsap.fromTo(barraSim, { '--banco': 0, '--voce': 0 }, { '--banco': 1, duration: 0.7, ease: 'expo.out' });
      const fx = faiscas(barraSim); let antes = 0;
      window.gsap.to(barraSim, { '--voce': 1, duration: 0.9, delay: 0.45, ease: 'expo.out', onUpdate() {
        const v = parseFloat(getComputedStyle(barraSim).getPropertyValue('--voce')) || 0;
        if (v > antes + 0.02) fx.emitir(pb + v * (1 - pb), 4); antes = v;
      } });
    } else { barraSim.style.setProperty('--banco', 1); barraSim.style.setProperty('--voce', 1); }
    const faixa = min > 0 ? `entre ${brl(min)} e ${brl(max)}` : `de até ${brl(max)}, com o desconto`;
    habilitar(true, mensagem(`\nFiz a simulação: sobra estimada ${faixa}.`));
  }
  calcular();
}
