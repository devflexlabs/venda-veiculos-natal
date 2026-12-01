'use client';
/* Simulador "Veja quanto sobra pra você".
   Carro (FIPE) + quilometragem + quanto falta pagar → faixa estimada de sobra, com as premissas do painel:
     a partir de   = venda mínima (fipe_venda_min% da FIPE) − saldo                (sem desconto)
     pode chegar a = venda máxima (fipe_venda_max% da FIPE) − saldo × (1 − desconto_max%)
   Qualquer carro participa (sem linha de corte por ano ou km); o prazo vem do painel.
   Formulário em etapas (Carro → Financiamento → Seus dados; validação em lib/etapas.ts). A estimativa só aparece
   ao concluir a última etapa, que grava a submissão (com a simulação) em /api/lead → planilha. No computador o cartão
   de resultado fica ao lado das etapas; no celular, aparece no lugar delas (data-fase no <form>).
   A mensagem do WhatsApp continua sem dados de contato. */
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { CfgTexto, useConfig } from '@/components/config/ConfigProvider';
import { Icone } from '@/components/ui/Icone';
import { Kin } from '@/components/ui/Kin';
import { Sticker } from '@/components/ui/Sticker';
import { H2_CENA } from '@/components/secoes/estilos';
import { linkWhatsApp } from '@/lib/config';
import { mascaraCpf, mascaraTelefone, validarContato, type Contato } from '@/lib/contato';
import {
  ROTULO_ETAPA,
  etapasVisiveis,
  validarCarro,
  validarDivida,
  type CampoCarro,
  type CampoDivida,
  type EntradaCarro,
  type EntradaDivida,
  type Etapa,
} from '@/lib/etapas';
import type { Lead } from '@/lib/lead';
import { confete, faiscas } from '@/lib/efeitos/varal';
import { evento } from '@/lib/evento';
import * as FIPE from '@/lib/fipe';
import { arred, brl, digitos, mascarar, type TipoMascara } from '@/lib/formato';
import { avisarSimuladorPronto } from '@/lib/sinais';
import { Combo, type ComboApi } from './Combo';

const POPULARES = ['GM - Chevrolet', 'VW - VolksWagen', 'Fiat', 'Ford', 'Renault', 'Hyundai', 'Toyota', 'Honda', 'Jeep', 'Nissan', 'Peugeot', 'Citroën', 'Mitsubishi', 'Kia Motors', 'BYD', 'Caoa Chery'];
const ANO_ZERO = 32000; // a FIPE usa 32000 para "zero km"
const rank = (x: FIPE.ItemFipe) => {
  const i = POPULARES.indexOf(x.nome);
  return i < 0 ? 999 : i;
};
const ordemMarcas = (a: FIPE.ItemFipe, b: FIPE.ItemFipe) => rank(a) - rank(b) || a.nome.localeCompare(b.nome);

type Estado = 'vazio' | 'ok' | 'negativo' | 'qualifica' | 'encerrada';
type Campo = 'km' | 'valor' | 'anoManual' | 'saldo' | 'parcela' | 'faltam';
type ComboEstado = { itens: FIPE.ItemFipe[]; texto: string; placeholder: string; disabled: boolean };
type Opcao = { value: string; label: string };

const MASCARAS: Record<Campo, TipoMascara> = { km: 'km', valor: 'brl', anoManual: 'int', saldo: 'brl', parcela: 'brl', faltam: 'int' };
const SEM_ANO: Opcao[] = [{ value: '', label: 'Escolha o modelo' }];
const CONTATO_VAZIO: Contato = { nome: '', telefone: '', email: '', cpf: '', consentimento: false };
type CampoErro = CampoCarro | CampoDivida | keyof Contato;
type Erros = Partial<Record<CampoErro, string>>;
/** id do campo de cada erro, na ordem em que aparecem na tela (o primeiro com erro recebe o foco) */
const ID_CAMPO: Record<CampoErro, string> = {
  marca: 'f-marca',
  modelo: 'f-modelo',
  ano: 'f-ano',
  anoManual: 'f-ano-manual',
  valor: 'f-valor',
  km: 'f-km',
  saldo: 'f-saldo',
  parcela: 'f-parcela',
  faltam: 'f-faltam',
  nome: 'f-nome',
  telefone: 'f-telefone',
  email: 'f-email',
  cpf: 'f-cpf',
  consentimento: 'f-consentimento',
};
type Resumo = { resultado: Lead['resultado']; sobraMin: number | null; sobraMax: number | null };

/** useState com espelho em ref: os cálculos (que rodam em timeouts e promessas) leem sempre o valor atual. */
function useEstado<T>(inicial: T) {
  const [valor, setValor] = useState(inicial);
  const ref = useRef(inicial);
  const definir = useRef((v: T) => {
    ref.current = v;
    setValor(v);
  }).current;
  return [valor, definir, ref] as const;
}

export function Simulador() {
  const cfg = useConfig();
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const movimento = useRef(true);

  /* ---------- estado do formulário ---------- */
  const [marca, setMarca, marcaRef] = useEstado<ComboEstado>({ itens: [], texto: '', placeholder: 'Carregando marcas…', disabled: true });
  const [modelo, setModelo, modeloRef] = useEstado<ComboEstado>({ itens: [], texto: '', placeholder: 'Escolha a marca primeiro', disabled: true });
  const cMarca = useRef<ComboApi>(null);
  const cModelo = useRef<ComboApi>(null);
  const [anos, setAnos] = useState<{ opcoes: Opcao[]; disabled: boolean }>({ opcoes: SEM_ANO, disabled: true });
  const [anoSel, setAnoSel, anoSelRef] = useEstado('');
  const [fipeBox, setFipeBox] = useState({ hidden: true, carregando: false, valor: '', mes: '' });
  const [manualHidden, setManualHidden, manualHiddenRef] = useEstado(true);
  const [modo, setModo, modoRef] = useEstado<'saldo' | 'parcelas'>('saldo');
  const [campos, setCampos, camposRef] = useEstado<Record<Campo, string>>({ km: '', valor: '', anoManual: '', saldo: '', parcela: '', faltam: '' });
  const [contato, setContato, contatoRef] = useEstado<Contato>(CONTATO_VAZIO);
  const [erros, setErros] = useState<Erros>({});
  /** a estimativa só aparece depois do concluir a última etapa; qualquer alteração volta a esconder */
  const [, setLiberado, liberadoRef] = useEstado(false);
  const [etapa, setEtapa, etapaRef] = useEstado(0);
  const [vendoResultado, setVendoResultado] = useState(false);
  const cartao = useRef<HTMLDivElement>(null);
  const resumo = useRef<Resumo | null>(null);

  /* ---------- estado do resultado ---------- */
  const [estado, setEstado] = useState<Estado>('vazio');
  const [deTexto, setDeTexto] = useState('a partir de ');
  const [ateHidden, setAteHidden] = useState(false);
  const [whats, setWhats] = useState({ ok: false, href: '#' });

  const laco = useRef<HTMLImageElement>(null);
  const res = useRef<HTMLDivElement>(null);
  const elMin = useRef<HTMLElement>(null);
  const elMax = useRef<HTMLElement>(null);
  const barraSim = useRef<HTMLDivElement>(null);
  const st = useRef({ marca: null as FIPE.ItemFipe | null, modelo: null as FIPE.ItemFipe | null, ano: null as string | null, anoNum: null as number | null, fipe: null as number | null, mes: '', ultimo: '' });
  const presenteAberto = useRef(false);
  const ultimaFaixa = useRef<[number, number]>([0, 0]);
  const rafs = useRef(new Map<HTMLElement, number>());
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  /* ---------- ações ---------- */
  const wa = (msg: string) => linkWhatsApp(cfgRef.current.whatsapp_numero, msg);
  const encerrada = () => Date.now() > Date.parse(cfgRef.current.data_limite);

  function limparAno() {
    const s = st.current;
    s.ano = null;
    s.anoNum = null;
    s.fipe = null;
    setAnos({ opcoes: SEM_ANO, disabled: true });
    setAnoSel('');
    setFipeBox((f) => ({ ...f, hidden: true }));
  }
  function limparModelo(placeholder: string) {
    setModelo({ itens: [], texto: '', placeholder, disabled: true });
    cModelo.current?.fechar();
  }
  function falhouFipe() {
    setManualHidden(false);
    evento('fipe_falhou', { umaVez: true });
  }

  /** contagem animada dos valores (escreve direto no elemento, quadro a quadro) */
  function contar(el: HTMLElement, de: number, para: number) {
    const t0 = performance.now();
    const dur = 900;
    cancelAnimationFrame(rafs.current.get(el) ?? 0);
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = brl(arred(de + (para - de) * e));
      if (k < 1) rafs.current.set(el, requestAnimationFrame(passo));
    };
    rafs.current.set(el, requestAnimationFrame(passo));
  }

  function mostrar(qual: Estado) {
    setEstado(qual);
    // a sobra positiva vira presente: o laço pousa no cartão e sai confete (uma vez por resultado novo)
    if (qual === 'ok' && !presenteAberto.current && movimento.current) {
      presenteAberto.current = true;
      setTimeout(() => {
        const alvo = laco.current ?? res.current;
        if (!alvo) return;
        const r = alvo.getBoundingClientRect();
        confete(r.left + r.width / 2, r.top + r.height / 2, 60);
      }, 350);
    }
    if (qual !== 'ok') presenteAberto.current = false;
  }
  function habilitar(ok: boolean, msg = '') {
    setWhats({ ok, href: ok ? wa(msg) : '#' });
  }
  function divida() {
    const c = camposRef.current;
    return modoRef.current === 'saldo' ? digitos(c.saldo) : digitos(c.parcela) * digitos(c.faltam);
  }
  function nomeMarca() {
    const s = st.current;
    return s.marca ? s.marca.nome.replace(/^(GM|VW) - /, '') : marcaRef.current.texto.trim();
  }
  function nomeModelo() {
    const s = st.current;
    return s.modelo ? s.modelo.nome : modeloRef.current.texto.trim();
  }
  function nomeCarro() {
    return [nomeMarca(), nomeModelo()].filter(Boolean).join(' ');
  }
  function mensagem(extra = '') {
    const s = st.current;
    const km = digitos(camposRef.current.km);
    const base = cfgRef.current.msg_encaixa
      .replace(/\{modelo\}/g, nomeCarro() || 'meu carro')
      .replace(/\{ano\}/g, s.anoNum ? (s.anoNum >= new Date().getFullYear() + 1 && String(s.ano).startsWith('32000') ? 'zero km' : String(s.anoNum)) : '')
      .replace(/\{km\}/g, km ? `${Math.round(km / 1000).toLocaleString('pt-BR')} mil km` : '')
      .replace(/\s+,/g, ',')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return base + extra;
  }

  function calcular() {
    const cfg = cfgRef.current;
    const s = st.current;
    const c = camposRef.current;
    if (encerrada()) {
      mostrar('encerrada');
      habilitar(true, cfg.msg_duvida);
      return;
    }
    resumo.current = null;
    if (!liberadoRef.current) {
      mostrar('vazio');
      habilitar(false);
      return;
    }
    const km = digitos(c.km);
    const modoManual = !manualHiddenRef.current && !s.fipe;
    if (modoManual) {
      const a = digitos(c.anoManual);
      s.anoNum = a >= 1980 && a <= new Date().getFullYear() + 1 ? a : null;
    }
    const valorCarro = s.fipe || digitos(c.valor);
    const temCarro = modoManual ? !!(s.anoNum && valorCarro) : !!(s.modelo && s.anoNum);

    if (!temCarro || !km) {
      mostrar('vazio');
      habilitar(false);
      return;
    }
    if (!cfg.sim_ativo) {
      resumo.current = { resultado: 'qualifica', sobraMin: null, sobraMax: null };
      mostrar('qualifica');
      habilitar(true, mensagem());
      return;
    }

    const d = divida();
    if (!valorCarro || !d) {
      mostrar('vazio');
      habilitar(true, mensagem());
      return;
    }

    const vMin = (valorCarro * cfg.fipe_venda_min) / 100;
    const vMax = (valorCarro * cfg.fipe_venda_max) / 100;
    const desc = cfg.desconto_max / 100;
    const sMin = vMin - d;
    const sMax = vMax - d * (1 - desc);
    const chave = [s.ano, km, d, valorCarro].join('|');
    if (chave !== s.ultimo) {
      s.ultimo = chave;
      evento('simulou');
    }

    if (sMax <= 0) {
      resumo.current = { resultado: 'negativo', sobraMin: arred(sMin), sobraMax: arred(sMax) };
      mostrar('negativo');
      evento('sobra_negativa', { umaVez: true });
      habilitar(true, mensagem('\nFiz a simulação: pela tabela, a venda não cobre a dívida toda. Quero ver como fica com o desconto.'));
      return;
    }
    mostrar('ok');
    evento('sobra_positiva', { umaVez: true });
    const min = Math.max(0, arred(sMin));
    const max = arred(sMax);
    resumo.current = { resultado: 'positivo', sobraMin: min, sobraMax: max };
    const bMin = elMin.current!;
    const bMax = elMax.current!;
    if (min <= 0) {
      setDeTexto('com o desconto, pode chegar a ');
      setAteHidden(true);
      if (movimento.current) contar(bMin, ultimaFaixa.current[1], max);
      else bMin.textContent = brl(max);
    } else {
      setDeTexto('a partir de ');
      setAteHidden(false);
      if (movimento.current) {
        contar(bMin, ultimaFaixa.current[0], min);
        contar(bMax, ultimaFaixa.current[1], max);
      } else {
        bMin.textContent = brl(min);
        bMax.textContent = brl(max);
      }
    }
    ultimaFaixa.current = [min, max];
    // a barra: cenário "pode chegar a" (venda máxima, quitação com desconto)
    const barra = barraSim.current!;
    const banco = d * (1 - desc);
    const pb = Math.max(0.08, Math.min(0.92, banco / vMax));
    barra.style.setProperty('--pb', pb.toFixed(3));
    if (movimento.current) {
      gsap.fromTo(barra, { '--banco': 0, '--voce': 0 }, { '--banco': 1, duration: 0.7, ease: 'expo.out' });
      const fx = faiscas(barra);
      let antes = 0;
      gsap.to(barra, {
        '--voce': 1, duration: 0.9, delay: 0.45, ease: 'expo.out',
        onUpdate() {
          const v = parseFloat(getComputedStyle(barra).getPropertyValue('--voce')) || 0;
          if (v > antes + 0.02) fx.emitir(pb + v * (1 - pb), 4);
          antes = v;
        },
      });
    } else {
      barra.style.setProperty('--banco', '1');
      barra.style.setProperty('--voce', '1');
    }
    const faixa = min > 0 ? `entre ${brl(min)} e ${brl(max)}` : `de até ${brl(max)}, com o desconto`;
    habilitar(true, mensagem(`\nFiz a simulação: sobra estimada ${faixa}.`));
  }

  /* ---------- carro: marca → modelo → ano → valor FIPE ---------- */
  async function aoEscolherMarca(x: FIPE.ItemFipe | null) {
    invalidar();
    limparErro('marca', 'modelo', 'ano');
    const s = st.current;
    s.marca = x;
    s.modelo = null;
    limparAno();
    limparModelo(x ? 'Carregando modelos…' : 'Escolha a marca primeiro');
    if (!x) return calcular();
    try {
      const ms = (await FIPE.modelos(x.codigo)).map((m) => ({ codigo: m.codigo, nome: m.nome }));
      setModelo({ ...modeloRef.current, itens: ms, disabled: false, placeholder: 'Digite o modelo' });
    } catch {
      falhouFipe();
      setModelo({ ...modeloRef.current, disabled: false, placeholder: 'Digite o modelo' });
    }
    calcular();
  }
  async function aoEscolherModelo(x: FIPE.ItemFipe | null) {
    invalidar();
    limparErro('modelo', 'ano');
    const s = st.current;
    s.modelo = x;
    limparAno();
    if (!x) return calcular();
    setAnos({ opcoes: [{ value: '', label: 'Carregando anos…' }], disabled: true });
    try {
      const as = await FIPE.anos(s.marca!.codigo, x.codigo);
      setAnos({
        opcoes: [
          { value: '', label: 'Escolha o ano' },
          ...as.map((a) => ({ value: String(a.codigo), label: parseInt(String(a.codigo), 10) >= ANO_ZERO ? 'Zero km' : a.nome.replace(/[<>&]/g, '') })),
        ],
        disabled: false,
      });
    } catch {
      falhouFipe();
      setAnos({ opcoes: [{ value: '', label: 'Ano indisponível' }], disabled: true });
    }
    calcular();
  }
  async function aoMudarAno(cod: string) {
    invalidar();
    limparErro('ano');
    const s = st.current;
    setAnoSel(cod);
    s.ano = cod || null;
    s.fipe = null;
    s.anoNum = cod ? Math.min(parseInt(cod, 10), new Date().getFullYear() + 1) : null;
    if (!cod) {
      setFipeBox((f) => ({ ...f, hidden: true }));
      return calcular();
    }
    setFipeBox({ hidden: false, carregando: true, valor: '…', mes: '' });
    try {
      const v = await FIPE.valor(s.marca!.codigo, s.modelo!.codigo, cod);
      if (anoSelRef.current !== cod) return;
      s.fipe = v.valor;
      s.mes = v.mes;
      setFipeBox({ hidden: false, carregando: true, valor: brl(v.valor), mes: v.mes ? `· ${v.mes}` : '' });
      setManualHidden(true);
      limparErro('ano');
    } catch {
      setFipeBox((f) => ({ ...f, hidden: true }));
      falhouFipe();
    }
    setFipeBox((f) => ({ ...f, carregando: false }));
    calcular();
  }

  /* ---------- campos de texto com máscara: recalcula 280ms depois da última tecla ---------- */
  function digitar(campo: Campo, valor: string) {
    invalidar();
    limparErro(campo);
    setCampos({ ...camposRef.current, [campo]: mascarar(valor, MASCARAS[campo]) });
    clearTimeout(espera.current);
    espera.current = setTimeout(calcular, 280);
  }
  const campo = (nome: Campo) => ({
    value: campos[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => digitar(nome, e.currentTarget.value),
  });

  /* ---------- etapas, validação e envio ---------- */
  /** qualquer alteração esconde a estimativa até a etapa final ser concluída de novo */
  function invalidar() {
    setLiberado(false);
  }
  function limparErro(...ks: CampoErro[]) {
    setErros((e) => {
      if (!ks.some((k) => e[k])) return e;
      const n = { ...e };
      for (const k of ks) delete n[k];
      return n;
    });
  }
  function mudarContato<K extends keyof Contato>(k: K, v: Contato[K]) {
    invalidar();
    setContato({ ...contatoRef.current, [k]: v });
    limparErro(k);
    calcular();
  }

  function entradaCarro(): EntradaCarro {
    const s = st.current;
    const c = camposRef.current;
    return {
      manual: !manualHiddenRef.current && !s.fipe,
      marca: !!s.marca,
      modelo: !!s.modelo,
      ano: !!s.ano,
      fipe: !!s.fipe,
      anoManual: digitos(c.anoManual),
      valor: digitos(c.valor),
      km: digitos(c.km),
    };
  }
  function entradaDivida(): EntradaDivida {
    const c = camposRef.current;
    return { modo: modoRef.current, saldo: digitos(c.saldo), parcela: digitos(c.parcela), faltam: digitos(c.faltam) };
  }
  function errosDaEtapa(qual: Etapa): Erros {
    if (qual === 'carro') return validarCarro(entradaCarro(), new Date().getFullYear() + 1);
    if (qual === 'financiamento') return validarDivida(entradaDivida());
    return validarContato(contatoRef.current);
  }

  /** rola só se o cartão não estiver inteiro na tela (abaixo do cabeçalho fixo) */
  function mostrarCartao(alvo: () => HTMLElement | null) {
    requestAnimationFrame(() => {
      const el = alvo();
      if (!el) return;
      const topo = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo')) || 0;
      const r = el.getBoundingClientRect();
      if (r.top < topo || r.bottom > innerHeight) el.scrollIntoView({ block: 'start', behavior: movimento.current ? 'smooth' : 'auto' });
    });
  }
  function irPara(i: number) {
    const lista = etapasVisiveis(cfgRef.current.sim_ativo);
    const nova = Math.max(0, Math.min(lista.length - 1, i));
    setEtapa(nova);
    requestAnimationFrame(() => document.getElementById(`etapa-${lista[nova]}`)?.focus({ preventScroll: true }));
    mostrarCartao(() => cartao.current);
  }
  const voltar = () => irPara(etapaRef.current - 1);
  function ajustar() {
    setVendoResultado(false);
    irPara(0);
  }

  function textoAno() {
    const s = st.current;
    return s.fipe
      ? (anos.opcoes.find((o) => o.value === anoSelRef.current)?.label ?? String(s.anoNum ?? ''))
      : String(digitos(camposRef.current.anoManual));
  }
  function montarLead(r: Resumo): Lead {
    const s = st.current;
    const c = camposRef.current;
    const q = new URLSearchParams(location.search);
    const utm = (k: string) => q.get(`utm_${k}`) ?? '';
    return {
      ...contatoRef.current,
      consentimento: true,
      marca: nomeMarca(),
      modelo: nomeModelo(),
      ano: textoAno(),
      km: digitos(c.km),
      valorCarro: s.fipe || digitos(c.valor),
      origemValor: s.fipe ? 'fipe' : 'manual',
      mesFipe: s.fipe ? s.mes : '',
      modoDivida: modoRef.current,
      divida: cfgRef.current.sim_ativo ? divida() : 0,
      ...r,
      utm: { source: utm('source'), medium: utm('medium'), campaign: utm('campaign'), content: utm('content'), term: utm('term') },
      pagina: location.href,
    };
  }

  /** Continuar / Ver quanto sobra (também com Enter em qualquer campo) */
  function avancar(e: React.FormEvent) {
    e.preventDefault();
    if (encerrada()) return calcular();
    const lista = etapasVisiveis(cfgRef.current.sim_ativo);
    const i = Math.min(etapaRef.current, lista.length - 1);
    const novos = errosDaEtapa(lista[i]);
    setErros(novos);
    const primeiro = (Object.keys(ID_CAMPO) as CampoErro[]).find((k) => novos[k]);
    if (primeiro) {
      // foco sem a rolagem nativa (que esconderia o indicador atrás do cabeçalho) e sem abrir a lista do combo,
      // que cobriria as outras mensagens de erro
      document.getElementById(ID_CAMPO[primeiro])?.focus({ preventScroll: true });
      if (primeiro === 'marca') cMarca.current?.fechar();
      if (primeiro === 'modelo') cModelo.current?.fechar();
      mostrarCartao(() => cartao.current);
      return;
    }
    if (i < lista.length - 1) return irPara(i + 1);
    concluir();
  }
  function concluir() {
    // se nada mudou desde o último envio, só volta ao resultado, sem gravar outra linha
    if (!liberadoRef.current) {
      setLiberado(true);
      calcular();
      const r = resumo.current;
      if (r) {
        fetch('/api/lead', {
          method: 'POST',
          keepalive: true,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(montarLead(r)),
        }).catch(() => {});
        evento('lead_enviado');
      }
    }
    setVendoResultado(true);
    mostrarCartao(() => (innerWidth < 960 ? res.current : cartao.current));
    // o botão que tinha o foco some: o foco vai para o resultado (leitores de tela anunciam a estimativa)
    requestAnimationFrame(() => res.current?.focus({ preventScroll: true }));
  }

  const erroProps = (k: CampoErro) => ({
    'aria-invalid': erros[k] ? true : undefined,
    'aria-describedby': erros[k] ? `erro-${k}` : undefined,
  });
  const erroTexto = (k: CampoErro) =>
    erros[k] ? (
      <small id={`erro-${k}`} className="campo-erro">
        {erros[k]}
      </small>
    ) : null;

  /* ---------- início: marcas da FIPE ---------- */
  useEffect(() => {
    movimento.current = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let vivo = true;
    (async () => {
      try {
        const ms = await FIPE.marcas();
        if (!vivo) return;
        setMarca({ ...marcaRef.current, itens: ms.map((m) => ({ codigo: m.codigo, nome: m.nome })), disabled: false, placeholder: 'Digite a marca, ex.: Fiat' });
      } catch {
        if (!vivo) return;
        setMarca({ ...marcaRef.current, disabled: false, placeholder: 'Digite a marca' });
        falhouFipe();
      }
      calcular();
      avisarSimuladorPronto();
    })();
    const mapa = rafs.current;
    return () => {
      vivo = false;
      clearTimeout(espera.current);
      mapa.forEach((id) => cancelAnimationFrame(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- roda uma vez; as funções leem refs
  }, []);

  const listaEtapas = etapasVisiveis(cfg.sim_ativo);
  const iEtapa = Math.min(etapa, listaEtapas.length - 1);
  const etapaAtual = listaEtapas[iEtapa];
  const ultima = iEtapa === listaEtapas.length - 1;
  const fase = estado === 'encerrada' ? 'encerrada' : vendoResultado ? 'resultado' : 'etapas';
  const oculta = (qual: Etapa) => vendoResultado || etapaAtual !== qual;

  return (
    <section className="simular relative scroll-mt-(--topo) px-(--gut) pt-[120px] pb-[96px]" id="simular" aria-labelledby="sim-titulo">
      <div className="sim-cab mx-auto max-w-[1180px]">
        <h2 id="sim-titulo" className={`kin ${H2_CENA}`}>
          <Kin>
            Veja quanto sobra pra <span className="marca-texto">você.</span>
          </Kin>
        </h2>
        <p className="mx-0 mt-[18px] mb-0 max-w-[46ch] text-txt-2">
          Leva um minuto. A Tabela FIPE entra como referência do valor do carro. Seus dados ficam com a FLEX, só para um
          consultor falar com você sobre a campanha.
        </p>
      </div>

      <form className="sim" data-sim data-fase={fase} noValidate onSubmit={avancar}>
        <div ref={cartao} className="sim-etapas" hidden={estado === 'encerrada'}>
          <ol className="sim-passos" aria-label="Etapas">
            {listaEtapas.map((et, i) => (
              <li key={et}>
                <button
                  type="button"
                  aria-current={!vendoResultado && i === iEtapa ? 'step' : undefined}
                  data-feita={vendoResultado || i < iEtapa ? '' : undefined}
                  disabled={vendoResultado || i >= iEtapa}
                  onClick={() => irPara(i)}
                >
                  <span className="passo-n">{i + 1}</span>
                  <span className="passo-rot">{ROTULO_ETAPA[et]}</span>
                </button>
              </li>
            ))}
          </ol>

          <fieldset className="sim-bloco" id="etapa-carro" tabIndex={-1} hidden={oculta('carro')}>
            <legend>
              <span className="no no-mini">
                <Icone nome="carro" />
              </span>
              Seu carro
            </legend>
            <Combo
              ref={cMarca}
              nome="marca"
              rotulo="Marca"
              rotuloLista="Marcas"
              itens={marca.itens}
              ordem={ordemMarcas}
              texto={marca.texto}
              placeholder={marca.placeholder}
              disabled={marca.disabled}
              onTexto={(t) => setMarca({ ...marcaRef.current, texto: t })}
              onEscolher={aoEscolherMarca}
              erro={erros.marca}
            />
            <Combo
              ref={cModelo}
              nome="modelo"
              rotulo="Modelo"
              rotuloLista="Modelos"
              itens={modelo.itens}
              texto={modelo.texto}
              placeholder={modelo.placeholder}
              disabled={modelo.disabled}
              onTexto={(t) => setModelo({ ...modeloRef.current, texto: t })}
              onEscolher={aoEscolherModelo}
              erro={erros.modelo}
            />
            <div className="duas">
              <div className="campo">
                <label htmlFor="f-ano">Ano</label>
                <select id="f-ano" disabled={anos.disabled} value={anoSel} onChange={(e) => aoMudarAno(e.currentTarget.value)} {...erroProps('ano')}>
                  {anos.opcoes.map((o) => (
                    <option key={o.value || 'vazio'} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {erroTexto('ano')}
              </div>
              <div className="campo">
                <label htmlFor="f-km">Quilometragem</label>
                <input id="f-km" type="text" inputMode="numeric" placeholder="Ex.: 85.000" autoComplete="off" {...campo('km')} {...erroProps('km')} />
                {erroTexto('km')}
              </div>
            </div>
            <div className={fipeBox.carregando ? 'fipe carregando' : 'fipe'} data-fipe hidden={fipeBox.hidden}>
              <span className="fipe-rot">
                Tabela FIPE <span data-fipe-mes>{fipeBox.mes}</span>
              </span>
              <b data-fipe-valor>{fipeBox.valor}</b>
            </div>
            <div className="manual" data-manual hidden={manualHidden}>
              <p className="manual-aviso">A Tabela FIPE não respondeu agora. Digite o ano e quanto você acha que o carro vale.</p>
              <div className="duas">
                <div className="campo">
                  <label htmlFor="f-ano-manual">Ano do carro</label>
                  <input id="f-ano-manual" type="text" inputMode="numeric" placeholder="Ex.: 2018" maxLength={4} {...campo('anoManual')} {...erroProps('anoManual')} />
                  {erroTexto('anoManual')}
                </div>
                <div className="campo">
                  <label htmlFor="f-valor">Valor aproximado</label>
                  <input id="f-valor" type="text" inputMode="numeric" placeholder="R$ 0" {...campo('valor')} {...erroProps('valor')} />
                  {erroTexto('valor')}
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset className="sim-bloco" id="etapa-financiamento" tabIndex={-1} data-bloco-divida hidden={oculta('financiamento')}>
            <legend>
              <span className="no no-mini">
                <Icone nome="banco" />
              </span>
              Seu financiamento
            </legend>
            <div className="alterna" role="radiogroup" aria-label="Como você prefere informar a dívida">
              {(
                [
                  ['saldo', 'Sei o saldo devedor'],
                  ['parcelas', 'Sei as parcelas'],
                ] as const
              ).map(([valor, rotulo]) => (
                <label key={valor}>
                  <input
                    type="radio"
                    name="modo"
                    value={valor}
                    checked={modo === valor}
                    onChange={() => {
                      invalidar();
                      setModo(valor);
                      calcular();
                    }}
                  />
                  <span>{rotulo}</span>
                </label>
              ))}
            </div>
            <div className="campo" data-modo="saldo" hidden={modo !== 'saldo'}>
              <label htmlFor="f-saldo">Quanto falta pagar</label>
              <input id="f-saldo" type="text" inputMode="numeric" placeholder="R$ 0" {...campo('saldo')} {...erroProps('saldo')} />
              {erroTexto('saldo')}
              <small>Está no app ou no boleto do banco, como &quot;saldo devedor&quot; ou &quot;valor para quitação&quot;.</small>
            </div>
            <div className="duas" data-modo="parcelas" hidden={modo !== 'parcelas'}>
              <div className="campo">
                <label htmlFor="f-parcela">Valor da parcela</label>
                <input id="f-parcela" type="text" inputMode="numeric" placeholder="R$ 0" {...campo('parcela')} {...erroProps('parcela')} />
                {erroTexto('parcela')}
              </div>
              <div className="campo">
                <label htmlFor="f-faltam">Parcelas que faltam</label>
                <input id="f-faltam" type="text" inputMode="numeric" placeholder="Ex.: 24" {...campo('faltam')} {...erroProps('faltam')} />
                {erroTexto('faltam')}
              </div>
            </div>
          </fieldset>

          <fieldset className="sim-bloco" id="etapa-dados" tabIndex={-1} data-bloco-contato hidden={oculta('dados')}>
            <legend>
              <span className="no no-mini">
                <Icone nome="conversa" />
              </span>
              Seus dados
            </legend>
            <div className="campo">
              <label htmlFor="f-nome">Nome</label>
              <input
                id="f-nome"
                type="text"
                autoComplete="name"
                maxLength={120}
                value={contato.nome}
                onChange={(e) => mudarContato('nome', e.currentTarget.value)}
                {...erroProps('nome')}
              />
              {erroTexto('nome')}
            </div>
            <div className="duas duas-larga">
              <div className="campo">
                <label htmlFor="f-telefone">Telefone</label>
                <input
                  id="f-telefone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="(51) 99999-9999"
                  value={contato.telefone}
                  onChange={(e) => mudarContato('telefone', mascaraTelefone(e.currentTarget.value))}
                  {...erroProps('telefone')}
                />
                {erroTexto('telefone')}
              </div>
              <div className="campo">
                <label htmlFor="f-email">E-mail</label>
                <input
                  id="f-email"
                  type="email"
                  autoComplete="email"
                  maxLength={120}
                  value={contato.email}
                  onChange={(e) => mudarContato('email', e.currentTarget.value)}
                  {...erroProps('email')}
                />
                {erroTexto('email')}
              </div>
            </div>
            <div className="campo">
              <label htmlFor="f-cpf">CPF</label>
              <input
                id="f-cpf"
                type="text"
                inputMode="numeric"
                placeholder="000.000.000-00"
                value={contato.cpf}
                onChange={(e) => mudarContato('cpf', mascaraCpf(e.currentTarget.value))}
                {...erroProps('cpf')}
              />
              {erroTexto('cpf')}
            </div>
            <div className="campo">
              <label className="consentimento" htmlFor="f-consentimento">
                <input
                  id="f-consentimento"
                  type="checkbox"
                  checked={contato.consentimento}
                  onChange={(e) => mudarContato('consentimento', e.currentTarget.checked)}
                  {...erroProps('consentimento')}
                />
                <span>Autorizo a FLEX a guardar estes dados e entrar em contato comigo sobre a campanha.</span>
              </label>
              {erroTexto('consentimento')}
            </div>
          </fieldset>

          <div className="sim-resumo" hidden={!vendoResultado}>
            <p className="sim-resumo-tit">Simulação enviada</p>
            <ul>
              <li>{[nomeCarro(), textoAno()].filter(Boolean).join(' · ')}</li>
              <li>{digitos(campos.km).toLocaleString('pt-BR')} km</li>
              {cfg.sim_ativo && <li>Dívida: {brl(divida())}</li>}
              <li>{contato.nome}</li>
            </ul>
            <button type="button" className="botao botao-fantasma" onClick={ajustar}>
              Ajustar dados
            </button>
          </div>

          <div className="sim-nav" hidden={vendoResultado}>
            {iEtapa > 0 && (
              <button type="button" className="botao botao-fantasma" onClick={voltar}>
                Voltar
              </button>
            )}
            <button type="submit" className="botao">
              {ultima ? 'Ver quanto sobra' : 'Continuar'}
            </button>
          </div>
        </div>

        <div
          ref={res}
          className={estado === 'ok' ? 'sim-resultado presente' : 'sim-resultado'}
          data-resultado
          aria-live="polite"
          role="region"
          aria-label="Resultado da simulação"
          tabIndex={-1}
        >
          <Sticker ref={laco} nome="laco" className="st-laco" data-laco />
          <div className="res-vazio" data-res="vazio" hidden={estado !== 'vazio'}>
            <Icone nome="calc" />
            <div>
              <p>Termine de preencher as etapas para ver quanto sobra pra você.</p>
              <p className="res-etapa">
                Etapa {iEtapa + 1} de {listaEtapas.length}
              </p>
            </div>
          </div>

          <div className="res-ok" data-res="ok" hidden={estado !== 'ok'}>
            <p className="res-rot">Sobra estimada para você</p>
            <p className="res-valores">
              <span className="de">
                {deTexto}
                <b ref={elMin} data-res-min>
                  R$ 0
                </b>
              </span>
              <span className="ate" hidden={ateHidden}>
                podendo chegar a{' '}
                <b ref={elMax} data-res-max>
                  R$ 0
                </b>
              </span>
            </p>
            <div ref={barraSim} className="barra barra-sim" data-barra-sim aria-hidden="true">
              <div className="trilho">
                <i className="seg-banco" />
                <i className="seg-voce" />
                <i className="brilho" />
              </div>
              <div className="barra-leg">
                <span className="leg-banco">
                  <b>1º</b> Banco
                </span>
                <span className="leg-voce">Você</span>
              </div>
            </div>
            <p className="res-aviso">
              <CfgTexto k="aviso_estimativa">
                É uma estimativa. O valor real depende da proposta do comprador e da negociação com o banco.
              </CfgTexto>
            </p>
          </div>

          <div className="res-neg" data-res="negativo" hidden={estado !== 'negativo'}>
            <p className="res-rot">Pela tabela, a venda não cobre a dívida inteira.</p>
            <p>O desconto na quitação pode virar o jogo. Manda pra gente: um consultor olha o seu contrato com calma.</p>
          </div>

          <div className="res-qualif" data-res="qualifica" hidden={estado !== 'qualifica'}>
            <p className="res-rot">O seu carro se encaixa na campanha.</p>
            <p>Manda pra gente pelo WhatsApp e um consultor faz a conta com você.</p>
          </div>

          <div className="res-fim" data-res="encerrada" hidden={estado !== 'encerrada'}>
            <p className="res-rot">A campanha de Natal terminou.</p>
            <p>Fala com a gente pelo WhatsApp para ver as condições de agora.</p>
          </div>

          <div className="res-acoes">
            <a
              className="botao botao-grande"
              data-whats
              href={whats.href}
              target="_blank"
              rel="noopener"
              aria-disabled={!whats.ok}
              onClick={(e) => {
                if (!whats.ok) {
                  e.preventDefault();
                  return;
                }
                evento('clique_whatsapp');
              }}
            >
              <Icone nome="conversa" />
              Enviar pelo WhatsApp
            </a>
            <a className="botao botao-fantasma" data-duvida href={wa(cfg.msg_duvida)} target="_blank" rel="noopener" onClick={() => evento('clique_duvida')}>
              Tenho dúvidas
            </a>
            <button type="button" className="botao botao-fantasma res-ajustar" hidden={estado === 'encerrada'} onClick={ajustar}>
              Ajustar dados
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
