/* Lead do simulador: o formato enviado para /api/lead, a validação no servidor e a linha da planilha. */
import { mascaraCpf, mascaraTelefone, validarContato } from './contato.ts';

export type Lead = {
  nome: string;
  telefone: string;
  email: string;
  cpf: string;
  consentimento: true;
  marca: string;
  modelo: string;
  ano: string;
  km: number;
  valorCarro: number;
  origemValor: 'fipe' | 'manual';
  mesFipe: string;
  modoDivida: 'saldo' | 'parcelas';
  divida: number;
  sobraMin: number | null;
  sobraMax: number | null;
  resultado: 'positivo' | 'negativo' | 'qualifica';
  utm: { source: string; medium: string; campaign: string; content: string; term: string };
  pagina: string;
};

export const COLUNAS: readonly string[] = [
  'Data/hora', 'Nome', 'Telefone', 'E-mail', 'CPF', 'Marca', 'Modelo', 'Ano', 'Km', 'Valor do carro',
  'Origem do valor', 'Mês FIPE', 'Modo da dívida', 'Dívida', 'Sobra mínima', 'Sobra máxima', 'Resultado',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'Página',
];

/** contato longo demais recusa o lead; os demais textos (carro e rastreamento) só são cortados, para não perder o contato */
const CONTATO = ['nome', 'telefone', 'email', 'cpf'] as const;
const OUTROS = ['marca', 'modelo', 'ano', 'mesFipe'] as const;
const UTM = ['source', 'medium', 'campaign', 'content', 'term'] as const;
const LIMITE = 200;
const LIMITE_PAGINA = 2000;

const ehObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown, max = LIMITE) => typeof x === 'string' && x.length <= max;
const ehTexto = (x: unknown) => typeof x === 'string';
const cortar = (s: string, max = LIMITE) => s.slice(0, max);
const naoNegativo = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const sobra = (x: unknown) => x === null || (typeof x === 'number' && Number.isFinite(x));

export function validarLead(x: unknown): { ok: true; lead: Lead } | { ok: false; erros: string[] } {
  if (!ehObjeto(x)) return { ok: false, erros: ['formato'] };
  const erros: string[] = [];
  for (const k of CONTATO) if (!texto(x[k])) erros.push(`formato: ${k}`);
  for (const k of OUTROS) if (!ehTexto(x[k])) erros.push(`formato: ${k}`);
  if (!ehTexto(x.pagina)) erros.push('formato: pagina');
  for (const k of ['km', 'valorCarro', 'divida'] as const) if (!naoNegativo(x[k])) erros.push(`formato: ${k}`);
  for (const k of ['sobraMin', 'sobraMax'] as const) if (!sobra(x[k])) erros.push(`formato: ${k}`);
  if (x.origemValor !== 'fipe' && x.origemValor !== 'manual') erros.push('formato: origemValor');
  if (x.modoDivida !== 'saldo' && x.modoDivida !== 'parcelas') erros.push('formato: modoDivida');
  if (x.resultado !== 'positivo' && x.resultado !== 'negativo' && x.resultado !== 'qualifica') erros.push('formato: resultado');
  const utm = x.utm;
  if (!ehObjeto(utm) || UTM.some((k) => !ehTexto(utm[k]))) erros.push('formato: utm');
  if (erros.length) return { ok: false, erros };

  const l = x as unknown as Lead;
  const contato = { nome: l.nome, telefone: l.telefone, email: l.email, cpf: l.cpf, consentimento: x.consentimento === true };
  const errosContato = Object.values(validarContato(contato)).filter((e): e is string => !!e);
  if (errosContato.length) return { ok: false, erros: errosContato };

  return {
    ok: true,
    lead: {
      ...l,
      nome: l.nome.trim(),
      email: l.email.trim().toLowerCase(),
      telefone: mascaraTelefone(l.telefone),
      cpf: mascaraCpf(l.cpf),
      consentimento: true,
      marca: cortar(l.marca),
      modelo: cortar(l.modelo),
      ano: cortar(l.ano),
      mesFipe: cortar(l.mesFipe),
      utm: {
        source: cortar(l.utm.source),
        medium: cortar(l.utm.medium),
        campaign: cortar(l.utm.campaign),
        content: cortar(l.utm.content),
        term: cortar(l.utm.term),
      },
      pagina: cortar(l.pagina, LIMITE_PAGINA),
    },
  };
}

const dataHora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' });

/** Texto que começa com = + - @ viraria fórmula na planilha: ganha um apóstrofo na frente. */
const celula = (v: string | number | null): string | number =>
  v === null ? '' : typeof v === 'number' ? v : /^[=+\-@]/.test(v) ? `'${v}` : v;

/** A linha da planilha, na ordem de COLUNAS. */
export function linhaPlanilha(lead: Lead, agora: Date): (string | number)[] {
  return [
    dataHora.format(agora), lead.nome, lead.telefone, lead.email, lead.cpf, lead.marca, lead.modelo, lead.ano, lead.km,
    lead.valorCarro, lead.origemValor, lead.mesFipe, lead.modoDivida, lead.divida, lead.sobraMin, lead.sobraMax,
    lead.resultado, lead.utm.source, lead.utm.medium, lead.utm.campaign, lead.utm.content, lead.utm.term, lead.pagina,
  ].map(celula);
}
