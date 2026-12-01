import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUNAS, linhaPlanilha, validarLead } from './lead.ts';
import { leadOk } from './lead.fixture.ts';

test('validarLead normaliza contato', () => {
  const r = validarLead(leadOk());
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.lead.telefone, '(51) 99999-8888');
    assert.equal(r.lead.cpf, '012.345.678-90');
    assert.equal(r.lead.email, 'ana@exemplo.com');
    assert.equal(r.lead.nome, 'Ana Souza');
  }
});

test('validarLead recusa contato inválido e sem consentimento', () => {
  const r = validarLead({ ...leadOk(), cpf: '123', consentimento: false });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.erros.sort(), ['Confira o CPF.', 'Para continuar, autorize o contato.']);
});

test('validarLead recusa formato errado', () => {
  for (const ruim of [
    null,
    'x',
    { ...leadOk(), km: 'muito' },
    { ...leadOk(), km: -1 },
    { ...leadOk(), resultado: 'talvez' },
    { ...leadOk(), origemValor: 'chute' },
    { ...leadOk(), modoDivida: 'outro' },
    { ...leadOk(), nome: 'a'.repeat(201) },
    { ...leadOk(), pagina: 5 },
    { ...leadOk(), utm: null },
    { ...leadOk(), utm: { source: 1 } },
    { ...leadOk(), sobraMin: 'x' },
  ]) {
    assert.equal(validarLead(ruim).ok, false, JSON.stringify(ruim)?.slice(0, 80));
  }
});

test('validarLead aceita simulador desligado e sobra negativa', () => {
  assert.equal(validarLead({ ...leadOk(), divida: 0, sobraMin: null, sobraMax: null, resultado: 'qualifica' }).ok, true);
  assert.equal(validarLead({ ...leadOk(), sobraMin: -15000, sobraMax: -6500, resultado: 'negativo' }).ok, true);
});

test('linhaPlanilha segue COLUNAS e o fuso de Brasília', () => {
  const r = validarLead(leadOk());
  assert.ok(r.ok);
  const linha = linhaPlanilha(r.lead, new Date('2026-12-01T10:00:00Z'));
  assert.equal(COLUNAS.length, 23);
  assert.equal(linha.length, COLUNAS.length);
  assert.equal(linha[0], '01/12/2026, 07:00:00');
  assert.equal(linha[1], 'Ana Souza');
  assert.equal(linha[4], '012.345.678-90');
  assert.equal(linha[8], 85000);
  assert.equal(linha[14], 11000);
  assert.equal(linha[17], 'instagram');
  assert.equal(linha[22], 'https://exemplo.com.br/?utm_source=instagram');
});

test('linhaPlanilha escapa o que viraria fórmula e troca null por vazio', () => {
  const r = validarLead({ ...leadOk(), nome: '=HYPERLINK("x")', modelo: '+Argo', sobraMin: null, sobraMax: null, resultado: 'qualifica' });
  assert.ok(r.ok);
  const linha = linhaPlanilha(r.lead, new Date());
  assert.equal(linha[1], `'=HYPERLINK("x")`);
  assert.equal(linha[6], `'+Argo`);
  assert.equal(linha[14], '');
  assert.equal(linha[15], '');
});

test('validarLead corta campos de rastreamento longos em vez de perder o lead', () => {
  const r = validarLead({
    ...leadOk(),
    pagina: 'https://exemplo.com.br/?fbclid=' + 'x'.repeat(3000),
    utm: { ...leadOk().utm, campaign: 'c'.repeat(500) },
    modelo: 'm'.repeat(300),
  });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.lead.pagina.length, 2000);
    assert.equal(r.lead.utm.campaign.length, 200);
    assert.equal(r.lead.modelo.length, 200);
  }
});

test('validarLead continua recusando contato longo demais', () => {
  assert.equal(validarLead({ ...leadOk(), email: 'a'.repeat(250) + '@exemplo.com' }).ok, false);
});
