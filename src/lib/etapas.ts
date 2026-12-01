/* Etapas do simulador: quais aparecem e o que cada uma exige para avançar.
   Sem imports: roda no navegador e nos testes do Node. */

export type Etapa = 'carro' | 'financiamento' | 'dados';

export const ROTULO_ETAPA: Record<Etapa, string> = { carro: 'Carro', financiamento: 'Financiamento', dados: 'Seus dados' };

/** Com o simulador desligado no painel, a etapa do financiamento some. */
export const etapasVisiveis = (simAtivo: boolean): Etapa[] =>
  simAtivo ? ['carro', 'financiamento', 'dados'] : ['carro', 'dados'];

/** `marca`, `modelo` e `ano`: escolhidos na lista; `fipe`: o valor da FIPE já chegou; `manual`: a FIPE falhou. */
export type EntradaCarro = {
  manual: boolean;
  marca: boolean;
  modelo: boolean;
  ano: boolean;
  fipe: boolean;
  anoManual: number;
  valor: number;
  km: number;
};
export type CampoCarro = 'marca' | 'modelo' | 'ano' | 'anoManual' | 'valor' | 'km';
export type ErrosCarro = Partial<Record<CampoCarro, string>>;

export function validarCarro(e: EntradaCarro, anoMaximo: number): ErrosCarro {
  const erros: ErrosCarro = {};
  if (e.manual) {
    if (!(e.anoManual >= 1980 && e.anoManual <= anoMaximo)) erros.anoManual = 'Informe o ano do carro (ex.: 2018).';
    if (!e.valor) erros.valor = 'Informe o valor aproximado.';
  } else {
    if (!e.marca) erros.marca = 'Escolha a marca na lista.';
    if (!e.modelo) erros.modelo = 'Escolha o modelo na lista.';
    if (!e.ano) erros.ano = 'Escolha o ano.';
    else if (!e.fipe) erros.ano = 'Aguarde o valor da Tabela FIPE.';
  }
  if (!e.km) erros.km = 'Informe a quilometragem.';
  return erros;
}

export type EntradaDivida = { modo: 'saldo' | 'parcelas'; saldo: number; parcela: number; faltam: number };
export type CampoDivida = 'saldo' | 'parcela' | 'faltam';
export type ErrosDivida = Partial<Record<CampoDivida, string>>;

export function validarDivida(e: EntradaDivida): ErrosDivida {
  const erros: ErrosDivida = {};
  if (e.modo === 'saldo') {
    if (!e.saldo) erros.saldo = 'Informe quanto falta pagar.';
  } else {
    if (!e.parcela) erros.parcela = 'Informe o valor da parcela.';
    if (!e.faltam) erros.faltam = 'Informe quantas parcelas faltam.';
  }
  return erros;
}
