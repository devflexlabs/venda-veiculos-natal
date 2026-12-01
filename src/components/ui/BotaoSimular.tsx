'use client';
import { evento } from '@/lib/evento';
import { Icone } from './Icone';

/** "Quero simular ↓": leva ao simulador (a rolagem suave é do Lenis, em historia.ts). */
export function BotaoSimular() {
  return (
    <a className="botao botao-grande" href="#simular" onClick={() => evento('clique_simular')}>
      Quero simular <Icone nome="seta" />
    </a>
  );
}
