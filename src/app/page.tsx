import { ConfigProvider } from '@/components/config/ConfigProvider';
import { Efeitos } from '@/components/Efeitos';
import { CenaComo, CenaDinheiro, CenaFim, CenaFio, CenaUsos } from '@/components/secoes/Cenas';
import { Duvidas, Fecho, Rodape, Voz } from '@/components/secoes/Final';
import { Hero } from '@/components/secoes/Hero';
import { Negocia } from '@/components/secoes/Negocia';
import { Topo } from '@/components/secoes/Topo';
import { Simulador } from '@/components/simulador/Simulador';
import { Sprite } from '@/components/ui/Icone';
import { MODO_PREVIA } from '@/lib/config';

export default function Pagina() {
  return (
    <ConfigProvider>
      {/* céu com bokeh (varal.ts desenha). No protótipo ele era inserido como 1º filho do body. */}
      <canvas
        data-bokeh
        aria-hidden="true"
        className="pointer-events-none fixed top-[-10vh] left-0 z-[-1] h-[120vh] w-screen opacity-90"
      />
      <Sprite />

      <a
        className="pular fixed top-[-60px] left-[12px] z-50 rounded-[12px] bg-green px-[16px] py-[10px] font-bold text-ink no-underline focus:top-[12px]"
        href="#simular"
      >
        Pular para o simulador
      </a>
      {MODO_PREVIA && (
        <div
          className="previa-aviso pointer-events-none fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-45 [transform:translateX(-50%)] rounded-full bg-[#F8AE23] px-[16px] py-[8px] [font:700_12px/1.3_Poppins,sans-serif] whitespace-nowrap text-[#16123F] shadow-[0_0_0_3px_#fff,0_10px_24px_-8px_rgba(2,1,14,.7)]"
          role="note"
        >
          Prévia para revisão · número do WhatsApp e valores ainda provisórios
        </div>
      )}

      <div className="ceu" aria-hidden="true" />

      <Topo />

      <main id="inicio">
        <Hero />
        <CenaComo />
        <CenaFio />
        <CenaDinheiro />
        <CenaUsos />
        <CenaFim />
        <Simulador />
        <Negocia />
        <Voz />
        <Duvidas />
        <Fecho />
      </main>

      <Rodape />

      <canvas className="confete pointer-events-none fixed inset-0 h-screen w-screen max-w-none z-35" data-confete aria-hidden="true" />

      <Efeitos />
    </ConfigProvider>
  );
}
