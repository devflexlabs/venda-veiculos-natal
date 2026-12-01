/* Lead de exemplo para os testes (não é usado pela página). */
import type { Lead } from './lead.ts';

export const leadOk = (): Lead => ({
  nome: '  Ana Souza ',
  telefone: '51999998888',
  email: 'Ana@Exemplo.com',
  cpf: '01234567890',
  consentimento: true,
  marca: 'Fiat',
  modelo: 'Argo 1.0',
  ano: '2020 Flex',
  km: 85000,
  valorCarro: 60000,
  origemValor: 'fipe',
  mesFipe: 'dezembro de 2026',
  modoDivida: 'saldo',
  divida: 40000,
  sobraMin: 11000,
  sobraMax: 29000,
  resultado: 'positivo',
  utm: { source: 'instagram', medium: 'social', campaign: 'natal', content: '', term: '' },
  pagina: 'https://exemplo.com.br/?utm_source=instagram',
});
