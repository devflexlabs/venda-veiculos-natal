/* Lado do servidor de /api/lead: valida o lead e repassa a linha para o Apps Script da planilha.
   O `fetch` é injetável para os testes. Os logs nunca levam dados de contato. */
import { COLUNAS, linhaPlanilha, validarLead } from './lead.ts';

export type Ambiente = { url?: string; segredo?: string };
export type Resposta = {
  status: number;
  corpo: { ok: true } | { ok: false; erro: 'invalido' | 'nao_configurado' | 'falha_planilha'; erros?: string[] };
};

const TEMPO_MAXIMO = 10000;

export async function registrarLead(corpo: unknown, amb: Ambiente, enviar: typeof fetch = fetch, agora = new Date()): Promise<Resposta> {
  const v = validarLead(corpo);
  if (!v.ok) return { status: 400, corpo: { ok: false, erro: 'invalido', erros: v.erros } };

  if (!amb.url || !amb.segredo) {
    console.error('[lead] LEADS_WEBHOOK_URL ou LEADS_WEBHOOK_SEGREDO não configurados: lead não gravado');
    return { status: 500, corpo: { ok: false, erro: 'nao_configurado' } };
  }

  try {
    const r = await enviar(amb.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ segredo: amb.segredo, cabecalho: [...COLUNAS], linha: linhaPlanilha(v.lead, agora) }),
      signal: AbortSignal.timeout(TEMPO_MAXIMO),
    });
    if (!r.ok) throw new Error(`status ${r.status}`);
    const resposta: unknown = await r.json().catch(() => null);
    const ok = typeof resposta === 'object' && resposta !== null && (resposta as { ok?: unknown }).ok === true;
    if (!ok) throw new Error(`resposta inesperada da planilha: ${JSON.stringify(resposta)?.slice(0, 200)}`);
    return { status: 200, corpo: { ok: true } };
  } catch (e) {
    console.error('[lead] falha ao gravar na planilha:', e instanceof Error ? e.message : e);
    return { status: 502, corpo: { ok: false, erro: 'falha_planilha' } };
  }
}
