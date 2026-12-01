'use client';
import { useEffect } from 'react';
import { carregarConfig } from '@/lib/config';
import { grao } from '@/lib/efeitos/grao';
import { iniciarHistoria } from '@/lib/efeitos/historia';
import { iniciarVarais, type Varais } from '@/lib/efeitos/varal';
import { evento } from '@/lib/evento';
import { simuladorPronto } from '@/lib/sinais';

/* Liga os efeitos da página na mesma ordem do protótipo (lp.js):
   grão → configuração → visita → varais + simulador → história da rolagem.
   Não renderiza nada; roda depois que toda a página já está no DOM. */
export function Efeitos() {
  useEffect(() => {
    const ctl = new AbortController();
    const movimento = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let desfazerHistoria = () => {};
    grao();
    (async () => {
      await carregarConfig();
      if (ctl.signal.aborted) return;
      evento('visita');
      let varais: Varais | null = null;
      try {
        varais = iniciarVarais({ movimento, signal: ctl.signal });
      } catch {
        /* sem varais, a história segue */
      }
      await simuladorPronto;
      if (ctl.signal.aborted) return;
      desfazerHistoria = iniciarHistoria({ movimento, varais });
    })();
    return () => {
      ctl.abort();
      desfazerHistoria();
    };
  }, []);
  return null;
}
