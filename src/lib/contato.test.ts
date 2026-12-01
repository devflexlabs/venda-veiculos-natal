import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpfValido, emailValido, mascaraCpf, mascaraTelefone, soDigitos, telefoneValido, validarContato } from './contato.ts';

test('soDigitos mantém zeros à esquerda', () => {
  assert.equal(soDigitos('012.345-6'), '0123456');
});

test('mascaraTelefone formata celular, fixo e parcial', () => {
  assert.equal(mascaraTelefone('51999998888'), '(51) 99999-8888');
  assert.equal(mascaraTelefone('5133334444'), '(51) 3333-4444');
  assert.equal(mascaraTelefone('519'), '(51) 9');
  assert.equal(mascaraTelefone(''), '');
});

test('mascaraTelefone tira +55 só quando passa de 11 dígitos', () => {
  assert.equal(mascaraTelefone('+55 (51) 99999-8888'), '(51) 99999-8888');
  assert.equal(mascaraTelefone('55999998888'), '(55) 99999-8888');
  assert.equal(mascaraTelefone('519999988881234'), '(51) 99999-8888');
});

test('mascaraCpf mantém zero à esquerda e corta em 11 dígitos', () => {
  assert.equal(mascaraCpf('01234567890'), '012.345.678-90');
  assert.equal(mascaraCpf('0123'), '012.3');
  assert.equal(mascaraCpf('012345678901234'), '012.345.678-90');
});

test('cpfValido confere dígitos verificadores', () => {
  assert.equal(cpfValido('529.982.247-25'), true);
  assert.equal(cpfValido('012.345.678-90'), true);
  assert.equal(cpfValido('529.982.247-26'), false);
  assert.equal(cpfValido('111.111.111-11'), false);
  assert.equal(cpfValido('5299822472'), false);
});

test('telefoneValido exige DDD e celular com 9', () => {
  assert.equal(telefoneValido('(51) 99999-8888'), true);
  assert.equal(telefoneValido('(51) 3333-4444'), true);
  assert.equal(telefoneValido('(51) 89999-8888'), false);
  assert.equal(telefoneValido('(05) 3333-4444'), false);
  assert.equal(telefoneValido('9999-8888'), false);
});

test('emailValido', () => {
  assert.equal(emailValido(' Ana@Exemplo.com.br '), true);
  assert.equal(emailValido('ana@exemplo'), false);
  assert.equal(emailValido('ana exemplo.com'), false);
});

test('validarContato devolve as mensagens exatas', () => {
  assert.deepEqual(validarContato({ nome: ' ', telefone: '', email: 'x', cpf: '123', consentimento: false }), {
    nome: 'Informe seu nome.',
    telefone: 'Informe um telefone com DDD.',
    email: 'Informe um e-mail válido.',
    cpf: 'Confira o CPF.',
    consentimento: 'Para continuar, autorize o contato.',
  });
  assert.deepEqual(
    validarContato({ nome: 'Ana', telefone: '(51) 99999-8888', email: 'ana@exemplo.com', cpf: '529.982.247-25', consentimento: true }),
    {},
  );
});

test('mascaraTelefone tira o 0 de operadora/DDD na frente', () => {
  assert.equal(mascaraTelefone('051 99999-8888'), '(51) 99999-8888');
  assert.equal(mascaraTelefone('0 55 51 99999-8888'), '(51) 99999-8888');
  assert.equal(telefoneValido('051 3333-4444'), true);
});
