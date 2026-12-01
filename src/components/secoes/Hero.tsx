import { CfgTexto, Contagem } from '@/components/config/ConfigProvider';
import { BotaoSimular } from '@/components/ui/BotaoSimular';
import { Kin } from '@/components/ui/Kin';
import { Sticker } from '@/components/ui/Sticker';
import { Filme } from './Filme';

/* 0 · abertura
   No celular: título, prazo, filme, botão (o "aqui embaixo" da narração) e só então o texto de apoio.
   No desktop (≥960px): texto à esquerda, celular e botão à direita. */
export function Hero() {
  return (
    <section
      className="hero relative isolate min-h-svh px-(--gut) pt-[calc(var(--topo)+62px)] pb-[56px] motion-reduce:min-h-auto md:grid md:items-center md:pt-[calc(var(--topo)+88px)]"
      aria-labelledby="hero-titulo"
    >
      <canvas className="varal" data-varal="hero" aria-hidden="true" />
      <Sticker
        nome="estrela"
        eager
        className="absolute top-[calc(var(--topo)+58px)] right-[14px] z-1 [--atraso:-1s] [--s:66px] md:top-[calc(var(--topo)+150px)] md:right-auto md:bottom-auto md:left-[calc(50%-70px)] md:[--s:104px]"
      />
      <Sticker
        nome="brilhos"
        className="hidden md:absolute md:top-[calc(var(--topo)+40px)] md:right-[5%] md:block md:[--atraso:-4s] md:[--s:84px]"
      />
      <div className="mx-auto grid max-w-[1240px] gap-[22px] md:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)] md:items-start md:gap-x-[clamp(40px,6vw,96px)] md:gap-y-[28px] md:[grid-template-areas:'texto_celular'_'texto_acao']">
        <div className="contents md:block md:self-center md:[grid-area:texto]">
          <h1
            id="hero-titulo"
            className="kin kin-hero order-1 text-(length:--fs-h1) leading-[.98] font-extrabold tracking-[-.04em]"
          >
            <Kin>
              Neste Natal, seu carro pode <span className="marca-texto">quitar</span> o próprio financiamento.
            </Kin>
          </h1>
          <p className="hero-lead order-5 mx-0 mt-[8px] mb-0 max-w-[34ch] text-[length:clamp(17px,2.2vw,21px)] text-txt-2 md:mt-[22px]">
            Você vende o carro, a FLEX negocia a quitação com desconto e traz o comprador. O banco recebe primeiro. O
            que sobrar é seu.
          </p>
          <p className="prazo order-2 m-0 flex flex-nowrap items-center gap-[12px] md:mt-[24px]">
            <span className="pilula text-[14px]">
              <CfgTexto k="faixa_urgencia">Campanha de Natal · até 31/12</CfgTexto>
            </span>
            <Contagem className="text-[15px] font-semibold whitespace-nowrap text-txt-2 tabular-nums" />
          </p>
        </div>
        <figure className="celular relative order-3 mx-auto mt-[4px] mb-0 w-[min(52vw,280px)] md:w-[min(100%,290px)] md:[grid-area:celular]">
          <Filme />
          <Sticker nome="arvore" eager className="absolute bottom-[4%] left-[-30%] z-2 [--atraso:-2s] [--s:52%] md:left-[-46%] md:[--s:62%]" />
          <Sticker nome="sino" eager className="absolute top-[8%] right-[-22%] z-2 [--atraso:-3.5s] [--s:38%]" />
          <figcaption className="absolute h-px w-px overflow-hidden [clip:rect(0_0_0_0)] md:static md:mt-[14px] md:h-auto md:w-auto md:overflow-visible md:text-center md:text-[13px] md:text-txt-3 md:[clip:auto]">
            Narrado por Ignácio Gambarra, Grupo FLEX
          </figcaption>
        </figure>
        <div className="hero-acao order-4 flex flex-col items-center gap-[12px] text-center md:[grid-area:acao]">
          <BotaoSimular />
          <p className="m-0 text-[14px] text-txt-3">Grátis, leva um minuto.</p>
        </div>
      </div>
    </section>
  );
}
