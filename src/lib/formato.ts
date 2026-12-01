export const brl = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/** Só os dígitos de um texto, como número (0 se vazio). */
export const digitos = (s: string | null | undefined) => Number(String(s || '').replace(/\D/g, '')) || 0;

/** Sem acentos e em minúsculas (para filtrar listas). */
export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Arredonda para a centena. */
export const arred = (n: number) => Math.round(n / 100) * 100;

export type TipoMascara = 'brl' | 'km' | 'int';

/** Máscara dos campos de dinheiro, km e número inteiro. */
export function mascarar(valor: string, tipo: TipoMascara) {
  const n = digitos(valor);
  return !n ? '' : tipo === 'brl' ? brl(n) : tipo === 'km' ? n.toLocaleString('pt-BR') : String(n);
}
