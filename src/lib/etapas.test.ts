import { test } from 'node:test';
import assert from 'node:assert/strict';
import { etapasVisiveis, validarCarro, validarDivida } from './etapas.ts';

const base = { manual: false, marca: true, modelo: true, ano: true, fipe: true, anoManual: 0, valor: 0, km: 85000 };

test('etapasVisiveis pula o financiamento com simulador desligado', () => {
  assert.deepEqual(etapasVisiveis(true), ['carro', 'financiamento', 'dados']);
  assert.deepEqual(etapasVisiveis(false), ['carro', 'dados']);
});

test('validarCarro: FIPE completa e km passam', () => {
  assert.deepEqual(validarCarro(base, 2027), {});
});

test('validarCarro: nada escolhido', () => {
  assert.deepEqual(validarCarro({ ...base, marca: false, modelo: false, ano: false, fipe: false, km: 0 }, 2027), {
    marca: 'Escolha a marca na lista.',
    modelo: 'Escolha o modelo na lista.',
    ano: 'Escolha o ano.',
    km: 'Informe a quilometragem.',
  });
});

test('validarCarro: ano escolhido com FIPE carregando', () => {
  assert.deepEqual(validarCarro({ ...base, fipe: false }, 2027), { ano: 'Aguarde o valor da Tabela FIPE.' });
});

test('validarCarro: modo manual exige só ano e valor digitados', () => {
  const manual = { ...base, manual: true, marca: false, modelo: false, ano: false, fipe: false };
  assert.deepEqual(validarCarro({ ...manual, anoManual: 2018, valor: 50000 }, 2027), {});
  assert.deepEqual(validarCarro({ ...manual, anoManual: 1975, valor: 0 }, 2027), {
    anoManual: 'Informe o ano do carro (ex.: 2018).',
    valor: 'Informe o valor aproximado.',
  });
  assert.deepEqual(validarCarro({ ...manual, anoManual: 2028, valor: 1 }, 2027), { anoManual: 'Informe o ano do carro (ex.: 2018).' });
});

test('validarDivida por modo', () => {
  assert.deepEqual(validarDivida({ modo: 'saldo', saldo: 40000, parcela: 0, faltam: 0 }), {});
  assert.deepEqual(validarDivida({ modo: 'saldo', saldo: 0, parcela: 900, faltam: 24 }), { saldo: 'Informe quanto falta pagar.' });
  assert.deepEqual(validarDivida({ modo: 'parcelas', saldo: 0, parcela: 900, faltam: 24 }), {});
  assert.deepEqual(validarDivida({ modo: 'parcelas', saldo: 0, parcela: 0, faltam: 0 }), {
    parcela: 'Informe o valor da parcela.',
    faltam: 'Informe quantas parcelas faltam.',
  });
});
