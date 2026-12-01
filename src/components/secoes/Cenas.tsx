import { Icone } from '@/components/ui/Icone';
import { Kin } from '@/components/ui/Kin';
import { Sticker } from '@/components/ui/Sticker';
import { APOIO, CENA, H2_CENA, PALCO } from './estilos';

/* As cenas da história contada pela rolagem (animações em lib/efeitos/historia.ts).
   Variáveis CSS escritas pela animação: --on (passos), --fio, --banco/--voce/--br (barra),
   --u e --pop (usos), --ano e --r (contrato encerrado). Sem elas, tudo fica no estado final. */

/* 1 · funciona assim */
export function CenaComo() {
  const passo = 'flex items-start gap-[.28em] text-(length:--fs-cena) [opacity:var(--on,1)] [transform:translateX(calc((1_-_var(--on,1))_*_18px))] [transition:opacity_.2s]';
  const stPasso = 'st-passo m-[-.06em_.02em_0_-.08em] [--s:clamp(60px,7vw,92px)]';
  const txt = 'passo-txt text-[1em] leading-[1.04] font-bold tracking-[-.035em] text-balance [&_b]:font-extrabold [&_b]:text-green';
  return (
    <section className={`${CENA} cena-como items-center motion-reduce:items-start`} aria-labelledby="como-titulo" data-cena="como">
      <canvas className="varal varal-cena" data-varal="cena" aria-hidden="true" />
      <div className={`${PALCO} relative z-1 lg:grid lg:grid-cols-[minmax(0,.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-x-[72px]`}>
        <h2 id="como-titulo" className={`kin ${H2_CENA} lg:col-[1] lg:row-[1]`}>
          <Kin>Funciona assim.</Kin>
        </h2>
        <ol className="processo mx-0 mt-[36px] mb-0 grid list-none gap-[18px] p-0 sm:gap-[22px] lg:col-[2] lg:row-[1/3] lg:m-0">
          <li className={passo} data-passo="0">
            <Sticker nome="celular" className={stPasso} />
            <span className={txt}>
              Você <b>simula</b>,
            </span>
          </li>
          <li className={passo} data-passo="1">
            <Sticker nome="etiqueta" className={stPasso} />
            <span className={txt}>
              <b>vende</b> o carro
            </span>
          </li>
          <li className={passo} data-passo="2">
            <Sticker nome="acordo" className={stPasso} />
            <span className={txt}>
              e a FLEX <b>cuida</b> da negociação.
            </span>
          </li>
        </ol>
        <p className={`${APOIO} lg:col-[1] lg:row-[2] lg:self-start`}>
          Sem troca de carro. Você vê os números antes e só segue se a proposta fizer sentido.
        </p>
      </div>
    </section>
  );
}

/* 2 · primeiro / depois */
export function CenaFio() {
  const item = 'fio-item relative grid grid-cols-[88px_1fr] items-start gap-x-[22px] md:grid-cols-[88px_minmax(0,780px)] md:gap-x-[36px] lg:grid-cols-[88px_minmax(0,1fr)]';
  const stNo = 'st-no relative z-1 row-[1/3] m-[-6px_0_0_-4px] [--s:96px]';
  const h3 = 'text-[length:clamp(26px,4.4vw,52px)] leading-[1.1] font-bold tracking-[-.03em]';
  const p = 'mx-0 mt-[14px] mb-0 max-w-[42ch] text-txt-2';
  return (
    <section
      className={`${CENA} cena-fio items-start lg:mx-auto lg:box-content lg:w-full lg:max-w-[1180px] lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-x-[72px]`}
      aria-labelledby="fio-titulo"
    >
      <h2 id="fio-titulo" className={`kin ${H2_CENA} mx-auto my-0 w-full max-w-[1180px] lg:sticky lg:top-[30vh] lg:m-0 lg:self-start`}>
        <Kin>O trabalho pesado fica com a gente.</Kin>
      </h2>
      <div className="fio relative mx-auto mt-[56px] mb-0 grid w-full max-w-[1180px] gap-[72px] md:gap-[96px] lg:m-0" data-fio>
        <svg
          className="fio-linha absolute top-[44px] bottom-[44px] left-[42px] h-[calc(100%-88px)] w-[4px] overflow-visible"
          viewBox="0 0 4 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path pathLength={1} d="M2 0V100" />
        </svg>
        <article className={item}>
          <Sticker nome="chave" className={stNo} />
          <h3 className={h3}>
            <span className="text-green">Primeiro,</span> a gente encontra um comprador para o seu carro.
          </h3>
          <p className={p}>Quem compra faz uma proposta. Você vê o valor antes de decidir qualquer coisa.</p>
        </article>
        <article className={item}>
          <Sticker nome="banco" className={stNo} />
          <h3 className={h3}>
            <span className="text-green">Depois,</span> a gente negocia com o banco um{' '}
            <span className="pilula pilula-ambar">desconto</span> para quitar a sua dívida.
          </h3>
          <p className={p}>É o desconto na quitação que faz sobrar mais da venda para você.</p>
        </article>
      </div>
    </section>
  );
}

/* 3 · o dinheiro (cena central) */
export function CenaDinheiro() {
  const frase = 'm-0 max-w-[17ch] text-(length:--fs-cena) leading-[1.06] font-bold tracking-[-.035em] text-balance [grid-area:1/1] motion-reduce:[grid-area:auto] lg:max-w-none lg:text-[length:clamp(44px,3.9vw,60px)]';
  return (
    <section className={`${CENA} cena-dinheiro items-center motion-reduce:items-start`} aria-labelledby="dinheiro-titulo" data-cena="dinheiro">
      <canvas className="varal varal-cena" data-varal="cena" aria-hidden="true" />
      <div className={`${PALCO} relative z-1 lg:grid lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-x-[72px]`}>
        <Sticker nome="dinheiro" className="st-dinheiro" />
        <h2 id="dinheiro-titulo" className="sr-only">
          Para onde vai o dinheiro da venda
        </h2>
        <div className="troca grid motion-reduce:gap-[18px]">
          <p className={`troca-a ${frase}`}>
            <span className="font-semibold text-txt-2">Quando a venda acontece,</span> o banco recebe <b>primeiro</b> o
            valor da quitação.
          </p>
          <p className={`troca-b ${frase} opacity-0 motion-reduce:opacity-100`}>
            E o que sobrar da venda vai direto para <span className="text-green">você.</span>
          </p>
        </div>
        <div
          className="barra"
          data-barra
          role="img"
          aria-label="Ilustração: o valor da venda paga primeiro a quitação no banco; a diferença fica com você."
        >
          <span className="barra-rot">Valor da venda do carro</span>
          <div className="trilho">
            <i className="seg-banco" />
            <i className="seg-voce" />
            <i className="brilho" />
          </div>
          <div className="barra-leg">
            <span className="leg-banco">
              <Icone nome="banco" />
              <b>1º</b> Banco · quitação com desconto
            </span>
            <span className="leg-voce">
              <Icone nome="carteira" />
              Você · o que sobra
            </span>
          </div>
          <Sticker
            nome="presente"
            className="absolute top-[-34px] right-[-10px] z-3 [--s:clamp(84px,9vw,120px)] [opacity:var(--voce,1)] [transform:scale(calc(.4_+_.6_*_var(--voce,1)))]"
          />
          <span className="barra-nota">Ilustração. Os valores do seu carro aparecem no simulador.</span>
        </div>
      </div>
    </section>
  );
}

/* 4 · dá para… (a frase completa troca três vezes) */
export function CenaUsos() {
  const uso =
    'uso flex items-start gap-[.35em] [grid-area:1/1] [opacity:var(--u,0)] [transform:translateY(calc((1_-_var(--u,0))_*_24px))] [filter:blur(calc((1_-_var(--u,0))_*_8px))] motion-reduce:[grid-area:auto] motion-reduce:opacity-100 motion-reduce:[filter:none] motion-reduce:[transform:none]';
  const stUso = 'st-uso m-[-.04em_.06em_0_-.08em] [--s:clamp(60px,6.6vw,92px)] [transform:scale(var(--pop,1))]';
  return (
    <section className={`${CENA} cena-usos items-center`} aria-labelledby="usos-titulo" data-cena="usos">
      <div className={`${PALCO} relative`}>
        {/* o título herda o tamanho dos títulos de cena (no protótipo, `.cena h2` vence `.usos-frase`) */}
        <h2 id="usos-titulo" className={`usos-frase ${H2_CENA} grid gap-[14px] leading-[1.06] lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-[.45em]`}>
          <span className="font-semibold text-txt-2">Dá para</span>
          <span className="usos-roda grid motion-reduce:gap-[14px]">
            <span className={uso} data-uso="0">
              <Sticker nome="cartao" className={stUso} />
              <span>pagar o cartão e se livrar de juros,</span>
            </span>
            <span className={uso} data-uso="1">
              <Sticker nome="dinheiro" className={stUso} />
              <span>guardar uma reserva</span>
            </span>
            <span className={uso} data-uso="2">
              <Sticker nome="carro" className={stUso} />
              <span>ou dar entrada num carro que caiba no seu bolso.</span>
            </span>
          </span>
        </h2>
        <Sticker nome="estrela" className="st-usos-estrela" />
        <p className={APOIO}>O que sobra é seu. O plano também.</p>
      </div>
    </section>
  );
}

/* 5 · contrato encerrado */
export function CenaFim() {
  const sub = 'fim-sub mx-0 mt-[18px] mb-0 text-[length:clamp(26px,4.6vw,56px)] font-semibold tracking-[-.03em]';
  return (
    <section className={`${CENA} cena-fim items-center`} aria-labelledby="fim-titulo" data-cena="fim">
      <div
        className={`${PALCO} grid justify-items-start lg:grid-cols-[auto_auto] lg:items-end lg:justify-start lg:gap-x-[48px] lg:[grid-template-areas:'tit_tit'_'sub_ano'_'sub_sem']`}
      >
        <h2 id="fim-titulo" className={`kin ${H2_CENA} lg:[grid-area:tit]`}>
          <Kin>
            <Sticker nome="contrato" className="st-inline m-[-.1em_.12em_0_-.06em] inline-block align-middle [--s:clamp(60px,6.4vw,88px)]" />
            Contrato encerrado.
          </Kin>
        </h2>
        <p className={`${sub} text-txt-2 lg:mb-[.9em] lg:self-end lg:[grid-area:sub]`}>e você começa</p>
        <p className="ano relative mx-0 mt-[4px] mb-0 flex text-[length:clamp(108px,29vw,260px)] leading-none font-extrabold tracking-[-.04em] tabular-nums lg:[grid-area:ano]">
          <span className="sr-only">2027</span>
          <span aria-hidden="true">202</span>
          <span className="rolo inline-block h-[1.02em] overflow-hidden" aria-hidden="true">
            <span className="rolo-in flex flex-col [transform:translateY(calc(var(--ano,0)_*_-50%))]">
              <b className="block h-[1.02em] font-extrabold">6</b>
              <b className="block h-[1.02em] font-extrabold text-green">7</b>
            </span>
          </span>
          <Sticker nome="brilhos" className="absolute top-[-.18em] right-[-.42em] [--atraso:-1.5s] [--s:.55em]" />
        </p>
        <p className={`${sub} fim-sem text-txt lg:mt-0 lg:[grid-area:sem]`}>
          sem essa <span className="riscado">parcela.</span>
        </p>
      </div>
    </section>
  );
}
