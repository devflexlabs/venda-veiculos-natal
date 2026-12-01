/* Eventos anônimos (sem dado pessoal, sem dado do carro) para /api/evento.
   Sem servidor (a rota só existe na versão com painel), a chamada falha em silêncio. */
const enviados = new Set<string>();

export function evento(tipo: string, { umaVez = false }: { umaVez?: boolean } = {}) {
  if (umaVez && enviados.has(tipo)) return;
  enviados.add(tipo);
  try {
    fetch('/api/evento', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tipo }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* sem servidor: tudo bem */
  }
}
