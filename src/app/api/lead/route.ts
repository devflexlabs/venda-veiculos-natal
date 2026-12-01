/* POST /api/lead: recebe a submissão do simulador e grava na planilha (ver docs/leads-planilha.md). */
import { registrarLead } from '@/lib/lead-servidor';

export async function POST(req: Request) {
  const corpo: unknown = await req.json().catch(() => null);
  const r = await registrarLead(corpo, {
    url: process.env.LEADS_WEBHOOK_URL,
    segredo: process.env.LEADS_WEBHOOK_SEGREDO,
  });
  return Response.json(r.corpo, { status: r.status });
}
