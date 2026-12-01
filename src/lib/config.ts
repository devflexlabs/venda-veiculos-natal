/* Parâmetros da campanha.
   Vêm de /api/config (editáveis no /admin da versão com painel); se a API falhar ou não existir,
   valem os padrões abaixo. Nada do que a pessoa digita sai do navegador, a não ser na mensagem
   do WhatsApp que ela mesma envia. */

/** Prévia para revisão: liga o `noindex` e o aviso amarelo fixo no rodapé da tela.
 *  Para publicar: `false` (e preencher os valores reais de PADRAO). */
export const MODO_PREVIA = true;

export type Config = {
  data_limite: string;
  whatsapp_numero: string;
  numero_provisorio: boolean;
  msg_encaixa: string;
  msg_duvida: string;
  faixa_urgencia: string;
  faq_quem_compra: string;
  faq_venda_nao_cobre: string;
  faq_tempo: string;
  sim_ativo: boolean;
  fipe_venda_min: number;
  fipe_venda_max: number;
  desconto_max: number;
  aviso_estimativa: string;
  negociapoa_ativo: boolean;
  lojista_aderente: string;
};

/** Chaves de texto que podem ser trocadas pelo painel (o antigo `data-cfg`). */
export type ChaveTexto = {
  [K in keyof Config]: Config[K] extends string ? K : never;
}[keyof Config];

export const PADRAO: Config = {
  data_limite: '2026-12-31T23:59:59-03:00',
  whatsapp_numero: '5551999999999',
  numero_provisorio: true,
  msg_encaixa: 'VEÍCULO – {modelo} {ano}, {km}',
  msg_duvida: 'Oi! Vi a campanha de Natal da venda do veículo e tenho uma dúvida.',
  faixa_urgencia: 'Campanha de Natal · até 31/12',
  faq_quem_compra:
    'A FLEX conecta você a compradores interessados no seu modelo. Quem compra faz uma proposta, e você só segue se o valor fizer sentido para você.',
  faq_venda_nao_cobre:
    'Antes de qualquer passo, você recebe a proposta com todos os números: o valor da venda e o valor da quitação negociada. Se a conta não fechar, você não é obrigado a seguir, e um consultor mostra outros caminhos para o seu contrato.',
  faq_tempo:
    'Depende do banco e de encontrar o comprador certo. O consultor te passa a previsão assim que a simulação fica pronta.',
  sim_ativo: true,
  fipe_venda_min: 85,
  fipe_venda_max: 95,
  desconto_max: 30,
  aviso_estimativa:
    'É uma estimativa. O valor real depende da proposta do comprador e da negociação com o banco.',
  negociapoa_ativo: false,
  lojista_aderente: '',
};

let carregando: Promise<Config> | null = null;

/** Busca a configuração uma única vez por carregamento de página. */
export function carregarConfig(): Promise<Config> {
  carregando ??= (async () => {
    try {
      const r = await fetch('/api/config', { headers: { accept: 'application/json' } });
      if (r.ok) return { ...PADRAO, ...(await r.json()) } as Config;
    } catch {
      /* vale o padrão */
    }
    return { ...PADRAO };
  })();
  return carregando;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "31 de dezembro", no fuso de Brasília; `null` se a data for inválida. */
export function dataFimPorExtenso(dataLimite: string): string | null {
  const fim = new Date(dataLimite);
  if (Number.isNaN(+fim)) return null;
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'numeric' })
      .formatToParts(fim)
      .map((p) => [p.type, p.value]),
  );
  return `${partes.day} de ${MESES[+partes.month - 1]}`;
}

/** Texto da contagem regressiva ("Faltam 30 dias", "Último dia", "Campanha encerrada"). */
export function textoContagem(dataLimite: string, agora = Date.now()): string {
  const ms = Date.parse(dataLimite) - agora;
  const dias = Math.ceil(ms / 86400e3);
  return ms <= 0 ? 'Campanha encerrada' : dias <= 1 ? 'Último dia' : `Faltam ${dias} dias`;
}

export const linkWhatsApp = (numero: string, msg: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
