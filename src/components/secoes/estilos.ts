/* Classes que se repetem entre as cenas da história (as que ficam presas na tela com a rolagem). */

/** Cena: ocupa a tela; com movimento reduzido, encolhe e nada fica preso. O `items-*` vem de cada cena. */
export const CENA = 'cena relative grid min-h-svh px-(--gut) py-[96px] motion-reduce:min-h-auto motion-reduce:py-[80px]';

/** Palco: a coluna central de cada cena. */
export const PALCO = 'palco mx-auto w-full max-w-[1180px]';

/** Título das cenas e do simulador. */
export const H2_CENA = 'text-(length:--fs-h2) font-extrabold tracking-[-.04em]';

/** Texto de apoio sob as cenas. */
export const APOIO = 'apoio mx-0 mt-[28px] mb-0 max-w-[40ch] text-[length:clamp(16px,1.6vw,19px)] text-txt-2';
