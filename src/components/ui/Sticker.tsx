/* Sticker (Fluent Emoji 3D com borda branca). Estilo base em .sticker (globals.css):
   tamanho em --s, atraso da flutuação em --atraso; posição vem por className. */
export type NomeSticker =
  | 'acordo' | 'arvore' | 'banco' | 'brilhos' | 'calendario' | 'carro' | 'cartao' | 'celular' | 'chave'
  | 'contrato' | 'dinheiro' | 'estrela' | 'etiqueta' | 'festa' | 'laco' | 'presente' | 'sino' | 'vela';

type Props = {
  nome: NomeSticker;
  className?: string;
  eager?: boolean;
  ref?: React.Ref<HTMLImageElement>;
} & Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width' | 'height' | 'loading' | 'className'>;

export function Sticker({ nome, className, eager = false, ...resto }: Props) {
  return (
    <img
      className={className ? `sticker ${className}` : 'sticker'}
      src={`/img/stickers/${nome}.png`}
      alt=""
      width={320}
      height={320}
      loading={eager ? 'eager' : 'lazy'}
      {...resto}
    />
  );
}
