import { Children, cloneElement, isValidElement, type ReactNode } from 'react';

/* Palavras cinéticas: divide o texto em <span class="w"><span>palavra</span></span>, preservando os
   espaços como texto e os elementos filhos (que também são divididos por dentro). É a mesma marcação
   que o protótipo montava no navegador (lp.js, `dividir`), agora feita no render — a animação
   (historia.ts) só move os `.w>span`.
   Componentes (ex.: <DataFim/>) não são divididos: o protótipo trocava o texto deles depois da divisão. */
export function Kin({ children }: { children: ReactNode }) {
  let k = 0;
  const andar = (n: ReactNode): ReactNode =>
    Children.map(n, (filho) => {
      if (typeof filho === 'string') {
        return filho.split(/(\s+)/).map((tok) => {
          if (!tok) return null;
          if (/^\s+$/.test(tok)) return tok;
          return (
            <span key={k++} className="w">
              <span>{tok}</span>
            </span>
          );
        });
      }
      if (isValidElement<{ children?: ReactNode }>(filho) && typeof filho.type === 'string' && filho.props.children != null) {
        return cloneElement(filho, undefined, andar(filho.props.children));
      }
      return filho;
    });
  return <>{andar(children)}</>;
}
