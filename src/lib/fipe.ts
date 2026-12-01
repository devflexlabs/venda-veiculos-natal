/* Tabela FIPE (API pública parallelum v1), primeiro pelo proxy com cache (/api/fipe/..., só na versão
   com painel). Se o proxy não existir, tenta a API pública direto (ela libera CORS).
   Só trafegam marca/modelo/ano: nenhum dado da pessoa. */
const PROXY = '/api/fipe/';
const DIRETO = 'https://parallelum.com.br/fipe/api/v1/carros/';
const memo = new Map<string, Promise<unknown>>();

export type ItemFipe = { codigo: string | number; nome: string };
export type ValorFipe = { valor: number; mes: string; ano: number; modelo: string; marca: string };

function buscar<T>(caminho: string): Promise<T> {
  const emCache = memo.get(caminho);
  if (emCache) return emCache as Promise<T>;
  const tentar = async (base: string) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const r = await fetch(base + caminho, { signal: ctrl.signal, headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('FIPE ' + r.status);
      return (await r.json()) as T;
    } finally {
      clearTimeout(t);
    }
  };
  const p = tentar(PROXY).catch(() => tentar(DIRETO));
  memo.set(caminho, p);
  p.catch(() => memo.delete(caminho));
  return p;
}

export const marcas = () => buscar<ItemFipe[]>('marcas');
export const modelos = (m: ItemFipe['codigo']) =>
  buscar<{ modelos?: ItemFipe[] }>(`marcas/${m}/modelos`).then((d) => d.modelos || []);
export const anos = (m: ItemFipe['codigo'], mo: ItemFipe['codigo']) =>
  buscar<ItemFipe[]>(`marcas/${m}/modelos/${mo}/anos`);

export async function valor(m: ItemFipe['codigo'], mo: ItemFipe['codigo'], a: string): Promise<ValorFipe> {
  const d = await buscar<{ Valor?: string; MesReferencia?: string; AnoModelo: number; Modelo: string; Marca: string }>(
    `marcas/${m}/modelos/${mo}/anos/${a}`,
  );
  const n = Number(String(d.Valor || '').replace(/[^\d,]/g, '').replace(',', '.'));
  if (!n) throw new Error('FIPE sem valor');
  return { valor: n, mes: (d.MesReferencia || '').trim(), ano: d.AnoModelo, modelo: d.Modelo, marca: d.Marca };
}
