'use client';
import { useConfig } from '@/components/config/ConfigProvider';

/** Bloco do #NegociaPortoAlegre: só aparece se o painel ligar (lojista aderente). */
export function Negocia() {
  const { negociapoa_ativo, lojista_aderente } = useConfig();
  return (
    <section
      className="negocia mx-auto mt-0 mb-[40px] flex max-w-[1180px] items-center gap-[16px] px-(--gut) text-txt-2"
      data-negocia
      hidden={!(negociapoa_ativo && lojista_aderente)}
      aria-label="#NegociaPortoAlegre"
    >
      <img src="/img/negocia-emblema-claro.svg" alt="" width={56} height={56} />
      <p>
        O lojista <b>{lojista_aderente}</b> faz parte do <b>#NegociaPortoAlegre</b>.
      </p>
    </section>
  );
}
