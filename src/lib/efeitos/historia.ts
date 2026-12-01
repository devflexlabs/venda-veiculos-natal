/* A história do filme contada pela rolagem.
   Cada cena é uma fala da narração; as presas (pin) avançam com o dedo (scrub).
   Sem movimento (prefers-reduced-motion): tudo fica no estado final, visível.
   Devolve uma função que desfaz tudo (pins, tweens, Lenis, listeners). */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { confete, faiscas, type Varais } from './varal';

const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (p: number, a: number, b: number) => cl((p - a) / (b - a));
const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const set = (el: Element | null | undefined, k: string, v: number | string) =>
  el && (el as HTMLElement).style.setProperty(k, typeof v === 'number' ? v.toFixed(4) : v);

type ComFesta = HTMLElement & { _festa?: boolean };

function estadoFinal(varais: Varais | null) {
  $$('.ic.tr').forEach((el) => set(el, '--d', 0));
  $$('.processo li').forEach((li) => set(li, '--on', 1));
  $$('.uso').forEach((u) => set(u, '--u', 1));
  const b = $('[data-barra]');
  set(b, '--banco', 1);
  set(b, '--voce', 1);
  set($('.cena-fim'), '--ano', 1);
  $$('.riscado').forEach((r) => set(r, '--r', 1));
  set($('[data-fio]'), '--fio', 0);
  if (varais?.rodape) varais.rodape.progresso(1);
}

export function iniciarHistoria({ movimento, varais }: { movimento: boolean; varais: Varais | null }): () => void {
  if (!movimento) {
    estadoFinal(varais);
    return () => {};
  }
  gsap.registerPlugin(ScrollTrigger);
  const ST = ScrollTrigger;
  const ctl = new AbortController();
  const { signal } = ctl;
  let lenis: Lenis | null = null;
  let tick: ((t: number) => void) | null = null;

  // rolagem suave (Lenis) sincronizada com o ScrollTrigger
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
  lenis.on('scroll', ST.update);
  tick = (t: number) => lenis?.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener(
      'click',
      (e) => {
        const alvo = a.getAttribute('href')!;
        if (alvo.length < 2) return;
        const el = $(alvo);
        if (!el) return;
        e.preventDefault();
        lenis?.scrollTo(el, { offset: -8, duration: 1.4 });
      },
      { signal },
    ),
  );

  const ctx = gsap.context(() => {
    const ceu = $('.ceu');
    const tom = (v: string) => set(ceu, '--tom', v);
    const INDIGO = 'rgba(44,37,159,.55)';
    const VERDE = 'rgba(63,174,80,.42)';

    /* títulos: palavras sobem da máscara (o hero na abertura; os outros quando entram) */
    for (const k of $$('.kin')) {
      const ws = $$('.w>span', k);
      const hero = k.classList.contains('kin-hero');
      const tl = gsap.timeline(hero ? { delay: 0.25 } : { scrollTrigger: { trigger: k, start: 'top 86%', once: true } });
      tl.from(ws, { yPercent: 112, rotate: 3, duration: 1.05, ease: 'expo.out', stagger: 0.045 });
      const mt = $('.marca-texto', k);
      if (mt) {
        set(mt, '--mt', '0%');
        tl.to(mt, { '--mt': '100%', duration: 0.7, ease: 'expo.out' }, '-=0.45');
      }
    }
    gsap.from('.prazo, .celular, .hero-acao, .hero-lead', { y: 28, opacity: 0, filter: 'blur(8px)', duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 0.75 });

    /* 1 · funciona assim: os três passos acendem em sequência, os ícones se desenham */
    const como = $('.cena-como');
    if (como) {
      const lis = $$('.processo li', como);
      const ics = $$('.ic.tr', como);
      lis.forEach((li) => set(li, '--on', 0.2));
      ics.forEach((ic) => set(ic, '--d', 1));
      ST.create({
        trigger: como, start: 'top top', end: '+=130%', pin: true, scrub: 0.6,
        onUpdate: ({ progress: p }) => {
          lis.forEach((li, i) => set(li, '--on', 0.2 + 0.8 * seg(p, 0.08 + i * 0.27, 0.3 + i * 0.27)));
          ics.forEach((ic, i) => set(ic, '--d', 1 - seg(p, 0.06 + i * 0.27, 0.32 + i * 0.27)));
        },
      });
    }

    /* 2 · primeiro / depois: o fio se desenha com a rolagem e liga os dois momentos */
    const fio = $('[data-fio]');
    if (fio) {
      set(fio, '--fio', 1);
      const ics = $$('.ic.tr', fio);
      ics.forEach((ic) => set(ic, '--d', 1));
      ST.create({
        trigger: fio, start: 'top 75%', end: 'bottom 55%', scrub: 0.5,
        onUpdate: ({ progress: p }) => {
          set(fio, '--fio', 1 - p);
          ics.forEach((ic, i) => set(ic, '--d', 1 - seg(p, i * 0.55, i * 0.55 + 0.3)));
        },
      });
      $$('.fio-item', fio).forEach((it) =>
        gsap.from(it.children, { y: 36, opacity: 0, filter: 'blur(6px)', duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: it, start: 'top 80%', once: true } }),
      );
    }

    /* 3 · o dinheiro: a barra enche o banco primeiro; depois a frase vira e a parte de "você" acende em verde */
    const din = $('.cena-dinheiro');
    if (din) {
      const barra = $('[data-barra]', din)!;
      const a = $('.troca-a', din)!;
      const b = $('.troca-b', din)!;
      set(barra, '--banco', 0);
      set(barra, '--voce', 0);
      const fx = faiscas(barra);
      let vAntes = 0;
      ST.create({
        trigger: din, start: 'top top', end: '+=170%', pin: true, scrub: 0.6,
        onUpdate: ({ progress: p }) => {
          set(barra, '--banco', seg(p, 0.06, 0.4));
          const troca = seg(p, 0.44, 0.56);
          a.style.opacity = (1 - troca).toFixed(3);
          a.style.filter = `blur(${(troca * 10).toFixed(1)}px)`;
          a.style.transform = `translateY(${(-24 * troca).toFixed(1)}px)`;
          b.style.opacity = troca.toFixed(3);
          b.style.filter = `blur(${((1 - troca) * 10).toFixed(1)}px)`;
          b.style.transform = `translateY(${(24 * (1 - troca)).toFixed(1)}px)`;
          const v = seg(p, 0.56, 0.86);
          set(barra, '--voce', v);
          if (v > vAntes + 0.002 && v < 1) fx.emitir(0.62 + v * 0.38, Math.min(14, 3 + Math.ceil((v - vAntes) * 90)));
          if (v >= 1 && vAntes < 1) {
            fx.emitir(1, 14);
            const r = barra.querySelector('.trilho')!.getBoundingClientRect();
            confete(r.right - r.width * 0.15, r.top, 70);
          }
          vAntes = v;
          set(barra, '--br', -0.4 + 1.6 * seg(p, 0.86, 1));
          tom(v > 0.2 ? VERDE : INDIGO);
        },
        onLeave: () => tom(INDIGO),
        onLeaveBack: () => tom(INDIGO),
      });
    }

    /* 4 · dá para…: a frase completa troca três vezes, cada uso desenha o seu ícone */
    const usos = $('.cena-usos');
    if (usos) {
      const us = $$('.uso', usos);
      us.forEach((u, i) => {
        set(u, '--u', i ? 0 : 1);
        set($('.ic', u), '--d', i ? 1 : 0);
      });
      ST.create({
        trigger: usos, start: 'top top', end: '+=160%', pin: true, scrub: 0.5,
        onUpdate: ({ progress: p }) => {
          const x = p * 2.4;
          us.forEach((u, i) => {
            const dist = x - i;
            const ativo = i === us.length - 1 ? cl(1 - Math.max(0, -dist) * 1.6) : cl(1 - Math.abs(dist) * 1.6);
            set(u, '--u', ativo);
            set($('.st-uso', u), '--pop', 0.55 + 0.45 * Math.min(1.08, ativo * 1.08));
          });
        },
      });
    }

    /* 5 · contrato encerrado: o documento se desenha, 2026 rola para 2027, "parcela" é riscada */
    const fim = $<ComFesta>('.cena-fim');
    if (fim) {
      const doc = $('.ic.tr', fim);
      const r = $('.riscado', fim);
      set(fim, '--ano', 0);
      set(r, '--r', 0);
      set(doc, '--d', 1);
      ST.create({
        trigger: fim, start: 'top top', end: '+=120%', pin: true, scrub: 0.6,
        onUpdate: ({ progress: p }) => {
          set(doc, '--d', 1 - seg(p, 0, 0.25));
          const k = seg(p, 0.3, 0.6);
          set(fim, '--ano', k < 1 ? 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2) : 1); // com leve passada (back)
          set(r, '--r', seg(p, 0.66, 0.86));
          if (k >= 0.98 && !fim._festa) {
            fim._festa = true;
            const a = $('.ano', fim)!.getBoundingClientRect();
            confete(a.right - a.width * 0.2, a.top + a.height * 0.3, 80);
          }
          if (k < 0.5) fim._festa = false;
          tom(k > 0.5 ? VERDE : INDIGO);
        },
        onLeave: () => tom(INDIGO),
        onLeaveBack: () => tom(INDIGO),
      });
    }

    /* stickers: entram com um "pop" de mola quando aparecem */
    $$('.sticker')
      .filter((el) => !el.matches('.st-passo, .st-laco, .st-festa, .st-uso'))
      .forEach((el) => {
        const hero = !!el.closest('.hero');
        gsap.from(el, {
          scale: 0.35, rotate: -16, opacity: 0, duration: 0.9, ease: 'back.out(2.2)',
          delay: hero ? 1.1 + Math.random() * 0.5 : 0,
          scrollTrigger: hero ? undefined : { trigger: el, start: 'top 90%', once: true },
        });
      });

    /* blocos que só entram (sem prender): ritmo entre as cenas presas */
    gsap.from('.sim-cab p, .sim > *', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.sim', start: 'top 82%', once: true } });
    gsap.from('.voz blockquote', { scale: 0.94, opacity: 0, filter: 'blur(10px)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.voz', start: 'top 75%', once: true } });
    gsap.from('.acordeao details', { y: 20, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.acordeao', start: 'top 85%', once: true } });

    /* rodapé: o varal recolhe e as luzes viram o logo */
    if (varais?.rodape) {
      const rodape = varais.rodape;
      let festa = false;
      ST.create({
        trigger: '.rodape', start: 'top bottom', end: 'bottom bottom', scrub: 0.4,
        onUpdate: ({ progress: p }) => {
          rodape.progresso(p);
          if (p >= 0.97 && !festa) {
            festa = true;
            const l = $('.rodape-logo')!.getBoundingClientRect();
            confete(l.left + l.width / 2, l.top + l.height * 0.4, 110, { abre: 1.3 });
          }
          if (p < 0.6) festa = false;
        },
      });
    }
  });

  // fontes e mídia mudam alturas: recalcula depois que tudo carrega
  document.fonts?.ready.then(() => !signal.aborted && ST.refresh());
  if (document.readyState === 'complete') queueMicrotask(() => !signal.aborted && ST.refresh());
  else addEventListener('load', () => ST.refresh(), { signal });

  return () => {
    ctl.abort();
    ctx.revert();
    if (tick) gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
}
