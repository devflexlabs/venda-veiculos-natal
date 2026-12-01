/* Tabela FIPE (API pública parallelum v1), sempre pelo proxy do Worker (/api/fipe/...), que guarda em cache.
   Se o proxy não existir (página aberta sem o Worker), tenta a API pública direto (ela libera CORS).
   Só trafegam marca/modelo/ano: nenhum dado da pessoa. */
const PROXY = '/api/fipe/';
const DIRETO = 'https://parallelum.com.br/fipe/api/v1/carros/';
const memo = new Map();

async function buscar(caminho) {
  if (memo.has(caminho)) return memo.get(caminho);
  const tentar = async (base) => {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const r = await fetch(base + caminho, { signal: ctrl.signal, headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('FIPE ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  };
  const p = tentar(PROXY).catch(() => tentar(DIRETO));
  memo.set(caminho, p);
  p.catch(() => memo.delete(caminho));
  return p;
}

export const marcas = () => buscar('marcas');
export const modelos = (m) => buscar(`marcas/${m}/modelos`).then((d) => d.modelos || []);
export const anos = (m, mo) => buscar(`marcas/${m}/modelos/${mo}/anos`);
export async function valor(m, mo, a) {
  const d = await buscar(`marcas/${m}/modelos/${mo}/anos/${a}`);
  const n = Number(String(d.Valor || '').replace(/[^\d,]/g, '').replace(',', '.'));
  if (!n) throw new Error('FIPE sem valor');
  return { valor: n, mes: (d.MesReferencia || '').trim(), ano: d.AnoModelo, modelo: d.Modelo, marca: d.Marca };
}
