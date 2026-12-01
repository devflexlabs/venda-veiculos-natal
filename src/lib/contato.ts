/* Dados de contato do lead: máscaras e validação.
   Sem imports: roda no navegador, na rota /api/lead e nos testes do Node. */

export type Contato = { nome: string; telefone: string; email: string; cpf: string; consentimento: boolean };
export type ErrosContato = Partial<Record<keyof Contato, string>>;

/** Só os dígitos, como texto (mantém zeros à esquerda, ao contrário de `digitos` em formato.ts). */
export const soDigitos = (s: string) => String(s || '').replace(/\D/g, '');

/** Dígitos do telefone: tira zeros na frente (nenhum DDD começa com 0; "051…" é hábito antigo), tira o +55
 *  quando o número passa de 11 dígitos e corta em 11. */
function digitosTelefone(s: string) {
  let d = soDigitos(s).replace(/^0+/, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  return d.slice(0, 11);
}

/** "(51) 99999-8888" ou "(51) 3333-4444"; parcial enquanto a pessoa digita. */
export function mascaraTelefone(s: string) {
  const d = digitosTelefone(s);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  const corte = d.length === 11 ? 5 : 4;
  return resto.length <= corte ? `(${ddd}) ${resto}` : `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** "012.345.678-90"; parcial enquanto a pessoa digita. */
export function mascaraCpf(s: string) {
  const d = soDigitos(s).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

export function telefoneValido(s: string) {
  const d = digitosTelefone(s);
  if (d.length !== 10 && d.length !== 11) return false;
  if (d[0] === '0' || d[1] === '0') return false;
  return d.length === 10 || d[2] === '9';
}

export function cpfValido(s: string) {
  const d = soDigitos(s);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

export const emailValido = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

export function validarContato(c: Contato): ErrosContato {
  const erros: ErrosContato = {};
  if (String(c.nome || '').trim().length < 2) erros.nome = 'Informe seu nome.';
  if (!telefoneValido(c.telefone)) erros.telefone = 'Informe um telefone com DDD.';
  if (!emailValido(c.email)) erros.email = 'Informe um e-mail válido.';
  if (!cpfValido(c.cpf)) erros.cpf = 'Confira o CPF.';
  if (c.consentimento !== true) erros.consentimento = 'Para continuar, autorize o contato.';
  return erros;
}
