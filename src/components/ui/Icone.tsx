/* Ícones em traço (um traço, mesma espessura). Os desenhos ficam no <Sprite/>;
   pathLength=1 permite desenhar o traço com a rolagem. */
export type NomeIcone =
  | 'calc' | 'tag' | 'escudo' | 'chave' | 'pct' | 'banco' | 'carteira' | 'cartao' | 'cofre' | 'carro'
  | 'doc' | 'cal' | 'som' | 'mudo' | 'play' | 'pausa' | 'conversa' | 'seta';

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="ic">
      <use href={`#i-${nome}`} />
    </svg>
  );
}

export function Sprite() {
  return (
    <svg className="absolute h-0 w-0 overflow-hidden" aria-hidden="true" focusable="false">
      <symbol id="i-calc" viewBox="0 0 48 48"><rect pathLength={1} x="12" y="5" width="24" height="38" rx="4" /><rect pathLength={1} x="16" y="10" width="16" height="8" rx="1.5" /><path pathLength={1} d="M17 25h2M23 25h2M29 25h2M17 31h2M23 31h2M29 31h2M17 37h2M23 37h2M29 37h2" /></symbol>
      <symbol id="i-tag" viewBox="0 0 48 48"><path pathLength={1} d="M7 9v14l18 18 16-16L23 7H9z" /><circle pathLength={1} cx="15" cy="15" r="3" /></symbol>
      <symbol id="i-escudo" viewBox="0 0 48 48"><path pathLength={1} d="M24 5l15 6v11c0 9-7 16-15 20C16 38 9 31 9 22V11z" /><path pathLength={1} d="M17 23l5 5 9-10" /></symbol>
      <symbol id="i-chave" viewBox="0 0 48 48"><circle pathLength={1} cx="15" cy="24" r="8" /><path pathLength={1} d="M23 24h19M36 24v7M41 24v5" /></symbol>
      <symbol id="i-pct" viewBox="0 0 48 48"><path pathLength={1} d="M13 35L35 13" /><circle pathLength={1} cx="15" cy="15" r="4.5" /><circle pathLength={1} cx="33" cy="33" r="4.5" /></symbol>
      <symbol id="i-banco" viewBox="0 0 48 48"><path pathLength={1} d="M6 18L24 8l18 10zM10 22v14M19 22v14M29 22v14M38 22v14M7 40h34" /></symbol>
      <symbol id="i-carteira" viewBox="0 0 48 48"><rect pathLength={1} x="6" y="12" width="36" height="28" rx="5" /><path pathLength={1} d="M6 19h28M31 26h11v7H31z" /></symbol>
      <symbol id="i-cartao" viewBox="0 0 48 48"><rect pathLength={1} x="6" y="11" width="36" height="26" rx="4" /><path pathLength={1} d="M6 19h36M12 30h9" /></symbol>
      <symbol id="i-cofre" viewBox="0 0 48 48"><path pathLength={1} d="M10 24c0-7 6-12 14-12 3 0 6 1 8 2l5-3v7c2 2 3 4 3 6v1h3v7h-4c-1 2-3 4-5 5v4h-6v-3h-8v3h-6v-5c-3-3-4-6-4-9z" /><path pathLength={1} d="M20 18h8" /></symbol>
      <symbol id="i-carro" viewBox="0 0 48 48"><path pathLength={1} d="M5 31v-7l6-10h26l6 10v7z" /><path pathLength={1} d="M5 24h38" /><circle pathLength={1} cx="14" cy="32" r="4.5" /><circle pathLength={1} cx="34" cy="32" r="4.5" /></symbol>
      <symbol id="i-doc" viewBox="0 0 48 48"><path pathLength={1} d="M11 5h18l8 8v30H11z" /><path pathLength={1} d="M29 5v8h8" /><path pathLength={1} d="M17 28l5 5 9-11" /></symbol>
      <symbol id="i-cal" viewBox="0 0 48 48"><rect pathLength={1} x="6" y="9" width="36" height="33" rx="5" /><path pathLength={1} d="M6 18h36M15 5v7M33 5v7" /></symbol>
      <symbol id="i-som" viewBox="0 0 48 48"><path pathLength={1} d="M8 19h8l10-8v26l-10-8H8z" /><path pathLength={1} d="M32 17c3 2 4 4.5 4 7s-1 5-4 7M37 12c5 3 7 7.5 7 12s-2 9-7 12" /></symbol>
      <symbol id="i-mudo" viewBox="0 0 48 48"><path pathLength={1} d="M8 19h8l10-8v26l-10-8H8z" /><path pathLength={1} d="M33 19l10 10M43 19L33 29" /></symbol>
      <symbol id="i-play" viewBox="0 0 48 48"><path pathLength={1} d="M16 10l24 14-24 14z" /></symbol>
      <symbol id="i-pausa" viewBox="0 0 48 48"><path pathLength={1} d="M17 10v28M31 10v28" /></symbol>
      <symbol id="i-conversa" viewBox="0 0 48 48"><path pathLength={1} d="M8 22c0-8 7-14 16-14s16 6 16 14-7 14-16 14c-2 0-4 0-6-1l-8 4 2-7c-3-3-4-6-4-10z" /><path pathLength={1} d="M17 22h.01M24 22h.01M31 22h.01" /></symbol>
      <symbol id="i-seta" viewBox="0 0 48 48"><path pathLength={1} d="M24 8v30M12 27l12 12 12-12" /></symbol>
    </svg>
  );
}
