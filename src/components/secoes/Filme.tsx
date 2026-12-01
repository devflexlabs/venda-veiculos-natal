'use client';
import { useEffect, useRef, useState } from 'react';
import { evento } from '@/lib/evento';
import { Icone } from '@/components/ui/Icone';

/** Filme do hero: toca mudo quando visível; "Ouvir o Ignácio" liga o som desde o começo. */
export function Filme() {
  const video = useRef<HTMLVideoElement>(null);
  const [comSom, setComSom] = useState(false);
  const comSomRef = useRef(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !comSomRef.current; // garante a propriedade (o atributo `muted` do SSR não basta em todo navegador)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else if (!comSomRef.current) v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const alternar = () => {
    const v = video.current;
    if (!v) return;
    const novo = !comSomRef.current;
    comSomRef.current = novo;
    setComSom(novo);
    v.muted = !novo;
    if (novo) {
      v.currentTime = 0;
      v.play().catch(() => {});
      evento('video_som', { umaVez: true });
    }
  };

  return (
    <div className="celular-tela relative aspect-9/16 overflow-hidden rounded-[40px] border-[10px] border-[#0E0B33] bg-noite-1 shadow-[0_50px_90px_-30px_rgba(2,1,14,.9),0_20px_40px_-20px_rgba(2,1,14,.7)] outline-[1.5px] outline-[rgba(255,255,255,.16)]">
      <video
        ref={video}
        className="size-full object-cover"
        src="/video/filme.mp4"
        poster="/video/filme-poster-inicio.jpg"
        muted
        playsInline
        loop
        preload="metadata"
        aria-label="Filme da campanha, narrado por Ignácio Gambarra"
      />
      <button className="som" type="button" aria-pressed={comSom} onClick={alternar}>
        <Icone nome="som" />
        {comSom ? (
          <span>
            Som<span className="longo"> ligado</span>
          </span>
        ) : (
          <span>
            Ouvir<span className="longo"> o Ignácio</span>
          </span>
        )}
      </button>
    </div>
  );
}
