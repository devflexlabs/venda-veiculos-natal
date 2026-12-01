import { CfgTexto, Contagem, DataFim } from '@/components/config/ConfigProvider';
import { BotaoSimular } from '@/components/ui/BotaoSimular';
import { Kin } from '@/components/ui/Kin';
import { Sticker } from '@/components/ui/Sticker';
import { H2_CENA } from './estilos';

/* Do fecho da narração ao rodapé. */

/* 7 · o fecho da narração */
export function Voz() {
  return (
    <section className="voz grid justify-items-center gap-[36px] px-(--gut) py-[120px] text-center" aria-labelledby="voz-titulo">
      <figure className="m-0 grid max-w-full justify-items-center gap-[28px]">
        <blockquote
          id="voz-titulo"
          className="m-0 w-[min(100%,12ch)] text-[length:clamp(38px,8.4vw,104px)] leading-none font-extrabold tracking-[-.04em] text-balance before:block before:text-[.8em] before:leading-[.6] before:text-green before:content-['“']"
        >
          Grupo FLEX, você no <span className="text-green">verde</span> de novo!
        </blockquote>
      </figure>
    </section>
  );
}

/* 8 · dúvidas */
const PERGUNTAS: { p: string; r: React.ReactNode; revisar?: boolean }[] = [
  { p: 'Preciso pagar alguma coisa para simular?', r: 'Não. A simulação é gratuita e sem compromisso.' },
  { p: 'Quem compra o carro?', r: <CfgTexto k="faq_quem_compra" />, revisar: true },
  { p: 'E se a venda não cobrir a quitação?', r: <CfgTexto k="faq_venda_nao_cobre" />, revisar: true },
  { p: 'Quanto tempo leva?', r: <CfgTexto k="faq_tempo" />, revisar: true },
  {
    p: 'O valor do simulador é garantido?',
    r: 'Não. É uma estimativa feita com a Tabela FIPE e com premissas da negociação. O valor real depende da proposta do comprador e do acordo com o banco, e você vê tudo antes de decidir.',
  },
  {
    p: 'Meus dados vão para algum lugar?',
    r: 'Seu nome, telefone, e-mail e CPF ficam guardados com a FLEX, junto com a simulação, só para um consultor entrar em contato com você sobre a campanha. A mensagem do WhatsApp continua sendo você quem envia.',
    revisar: true,
  },
  {
    p: 'Preciso trocar de carro com vocês?',
    r: 'Não. A FLEX não faz troca: conecta você a um comprador e cuida da quitação. O que sobrar é seu, para usar como quiser.',
  },
];

export function Duvidas() {
  return (
    <section className="duvidas mx-auto max-w-[900px] px-(--gut) py-[96px]" aria-labelledby="duv-titulo">
      <h2 id="duv-titulo" className="kin mb-[28px] text-[length:clamp(32px,5.4vw,56px)] font-extrabold tracking-[-.04em]">
        <Kin>Dúvidas comuns</Kin>
      </h2>
      <div className="acordeao">
        {PERGUNTAS.map(({ p, r, revisar }) => (
          <details key={p}>
            <summary>{p}</summary>
            <p data-revisar={revisar ? '' : undefined}>{r}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* 9 · prazo */
export function Fecho() {
  return (
    <section className="fecho relative grid justify-items-center gap-[26px] px-(--gut) pt-[120px] pb-[96px] text-center" aria-labelledby="fecho-titulo">
      <canvas className="varal varal-cena" data-varal="cena" aria-hidden="true" />
      <div className="fecho-stickers flex items-end justify-center gap-[4px]">
        <Sticker nome="calendario" className="[--s:150px]" />
        <Sticker nome="vela" className="[--atraso:-1.2s] [--s:92px]" />
      </div>
      <h2 id="fecho-titulo" className={`kin ${H2_CENA} max-w-[15ch]`}>
        <Kin>
          A campanha vai só até dia{' '}
          <span className="pilula pilula-ambar">
            <DataFim />
          </span>
          .
        </Kin>
      </h2>
      <Contagem as="p" className="m-0 text-[18px] font-semibold whitespace-nowrap text-txt-2 tabular-nums" />
      <BotaoSimular />
    </section>
  );
}

/* rodapé: o varal se recolhe e vira o logo */
export function Rodape() {
  return (
    <footer className="rodape overflow-hidden px-(--gut) pt-[24px] pb-[120px] text-center">
      <div className="rodape-logo relative mx-auto aspect-square w-[min(88vw,440px)]" data-rodape>
        <canvas className="varal varal-rodape" data-varal="rodape" aria-hidden="true" />
        <img className="absolute inset-0 h-full w-full [opacity:var(--logo,1)]" src="/img/logo-noite.png" alt="Grupo FLEX" width={440} height={440} data-logo-rodape />
        <Sticker nome="festa" className="st-festa absolute top-[6%] right-[-4%] z-2 [--s:24%] [opacity:var(--logo,1)]" />
      </div>
      <p className="mx-auto mt-[8px] mb-0 max-w-[70ch] text-[13px] leading-[1.6] text-txt-3">
        Valores e condições dependem da negociação com cada banco e da proposta do comprador. A estimativa do simulador
        usa a Tabela FIPE como referência e não é proposta de compra nem garantia de quitação. A FLEX não faz troca de
        veículo.
      </p>
      <p className="mx-auto mt-[8px] mb-0 max-w-[70ch] text-[13px] leading-[1.6] text-txt-3">Campanha de Natal · Grupo FLEX</p>
    </footer>
  );
}
