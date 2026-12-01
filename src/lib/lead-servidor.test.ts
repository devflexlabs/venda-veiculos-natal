import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUNAS } from './lead.ts';
import { leadOk } from './lead.fixture.ts';
import { registrarLead } from './lead-servidor.ts';

type Init = { body: string; method: string; signal?: AbortSignal };

test('grava: 200 e manda segredo, cabeçalho e linha', async () => {
  let url = '';
  let enviado: { segredo: string; cabecalho: string[]; linha: unknown[] } | undefined;
  let metodo = '';
  const enviar = async (u: string, init: Init) => {
    url = u;
    metodo = init.method;
    enviado = JSON.parse(init.body);
    return Response.json({ ok: true });
  };
  const r = await registrarLead(leadOk(), { url: 'https://script.exemplo/exec', segredo: 's3' }, enviar as unknown as typeof fetch);
  assert.deepEqual(r, { status: 200, corpo: { ok: true } });
  assert.equal(url, 'https://script.exemplo/exec');
  assert.equal(metodo, 'POST');
  assert.equal(enviado?.segredo, 's3');
  assert.deepEqual(enviado?.cabecalho, [...COLUNAS]);
  assert.equal(enviado?.linha.length, COLUNAS.length);
  assert.equal(enviado?.linha[4], '012.345.678-90');
});

test('payload inválido: 400 sem chamar a planilha', async () => {
  const enviar = async () => {
    throw new Error('não devia chamar a planilha');
  };
  const r = await registrarLead({ ...leadOk(), cpf: '1' }, { url: 'u', segredo: 's' }, enviar as unknown as typeof fetch);
  assert.equal(r.status, 400);
  assert.equal(r.corpo.ok, false);
  if (!r.corpo.ok) {
    assert.equal(r.corpo.erro, 'invalido');
    assert.deepEqual(r.corpo.erros, ['Confira o CPF.']);
  }
});

test('sem URL ou segredo: 500 nao_configurado', async () => {
  const enviar = async () => Response.json({ ok: true });
  for (const amb of [{}, { url: 'u' }, { segredo: 's' }]) {
    const r = await registrarLead(leadOk(), amb, enviar as unknown as typeof fetch);
    assert.deepEqual(r, { status: 500, corpo: { ok: false, erro: 'nao_configurado' } });
  }
});

test('planilha responde HTML, {ok:false}, status 500 ou lança: 502 falha_planilha', async () => {
  for (const enviar of [
    async () => new Response('<html>erro</html>', { status: 200 }),
    async () => Response.json({ ok: false, erro: 'segredo' }),
    async () => new Response('x', { status: 500 }),
    async () => {
      throw new Error('timeout');
    },
  ]) {
    const r = await registrarLead(leadOk(), { url: 'u', segredo: 's' }, enviar as unknown as typeof fetch);
    assert.deepEqual(r, { status: 502, corpo: { ok: false, erro: 'falha_planilha' } });
  }
});
