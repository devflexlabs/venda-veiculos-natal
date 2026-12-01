'use client';
import { useEffect, useState } from 'react';
import { evento } from '@/lib/evento';

/** Topo fixo: ganha vidro fosco depois de 40px de rolagem. */
export function Topo() {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const rolar = () => setRolou(scrollY > 40);
    addEventListener('scroll', rolar, { passive: true });
    rolar();
    return () => removeEventListener('scroll', rolar);
  }, []);
  return (
    <header
      className={`topo fixed inset-x-0 top-0 z-30 flex h-(--topo) items-center justify-between px-(--gut) [transition:background-color_.4s,backdrop-filter_.4s,box-shadow_.4s] ${
        rolou ? 'rolou bg-[rgba(7,5,31,.72)] shadow-[0_1px_0_rgba(255,255,255,.08)] backdrop-blur-[18px] backdrop-saturate-[1.3]' : ''
      }`}
    >
      <a className="topo-marca" href="#inicio" aria-label="Grupo FLEX, início">
        <img className="h-[30px] w-auto" src="/img/logo-branco.png" alt="Grupo FLEX" width={132} height={40} />
      </a>
      <a className="botao botao-sm" href="#simular" onClick={() => evento('clique_simular')}>
        Simular
      </a>
    </header>
  );
}
