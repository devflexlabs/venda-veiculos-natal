'use client';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { ItemFipe } from '@/lib/fipe';
import { semAcento } from '@/lib/formato';

export type ComboApi = { fechar(): void };

type Props = {
  nome: 'marca' | 'modelo';
  rotulo: string;
  rotuloLista: string;
  itens: ItemFipe[];
  /** ordem da lista quando nada foi digitado (ex.: marcas populares primeiro) */
  ordem?: ((a: ItemFipe, b: ItemFipe) => number) | null;
  texto: string;
  placeholder: string;
  disabled: boolean;
  onTexto(texto: string): void;
  onEscolher(item: ItemFipe | null): void;
  /** mensagem de erro do campo (aparece abaixo, ligada por aria-describedby) */
  erro?: string;
  ref?: Ref<ComboApi>;
};

const limpo = (s: string) => s.replace(/[<>&]/g, '');

/** Combobox acessível (lista filtrável, sem acento), com setas, Enter e Esc. */
export function Combo({ nome, rotulo, rotuloLista, itens, ordem, texto, placeholder, disabled, onTexto, onEscolher, erro, ref }: Props) {
  const inputId = `f-${nome}`;
  const listaId = `l-${nome}`;
  const lista = useRef<HTMLUListElement>(null);
  const [aberta, setAberta] = useState(false);
  const [visiveis, setVisiveis] = useState<ItemFipe[]>([]);
  const [ativo, setAtivo] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fechar = () => {
    setAberta(false);
    setAtivo(-1);
  };
  useImperativeHandle(ref, () => ({ fechar }), []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const filtrar = (valor: string) => {
    const q = semAcento(valor.trim());
    const base = !q && ordem ? [...itens].sort(ordem) : itens;
    return (q ? base.filter((x) => semAcento(x.nome).includes(q)) : base).slice(0, 80);
  };
  const abrir = (valor: string) => {
    const vis = filtrar(valor);
    setVisiveis(vis);
    setAberta(true);
    setAtivo(-1);
    return vis;
  };
  const escolher = (i: number) => {
    const x = visiveis[i];
    if (!x) return;
    onTexto(x.nome);
    fechar();
    onEscolher(x);
  };

  // a opção marcada pelas setas fica sempre à vista na lista
  useEffect(() => {
    if (aberta && ativo >= 0) lista.current?.querySelector(`#${listaId}-${ativo}`)?.scrollIntoView({ block: 'nearest' });
  }, [aberta, ativo, listaId]);

  return (
    <div className="campo combo" data-combo={nome}>
      <label htmlFor={inputId}>{rotulo}</label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={aberta}
        aria-controls={listaId}
        aria-activedescendant={aberta && ativo >= 0 ? `${listaId}-${ativo}` : undefined}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `erro-${nome}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        value={texto}
        onFocus={(e) => abrir(e.currentTarget.value)}
        onChange={(e) => {
          onTexto(e.currentTarget.value);
          abrir(e.currentTarget.value);
          onEscolher(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            const vis = aberta ? visiveis : abrir(e.currentTarget.value);
            const de = aberta ? ativo : -1;
            setAtivo(Math.min(vis.length - 1, de + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setAtivo(Math.max(0, ativo - 1));
          } else if (e.key === 'Enter') {
            if (aberta && ativo >= 0) {
              e.preventDefault();
              escolher(ativo);
            }
          } else if (e.key === 'Escape') fechar();
        }}
        onBlur={() => {
          timer.current = setTimeout(fechar, 120);
        }}
      />
      <ul
        ref={lista}
        id={listaId}
        role="listbox"
        aria-label={rotuloLista}
        hidden={!aberta}
        data-lenis-prevent /* a rolagem suave da página (Lenis) não sequestra a roda/toque: a lista rola sozinha */
        onMouseDown={(e) => e.preventDefault() /* não perde o foco antes do clique */}
        onClick={(e) => {
          const li = (e.target as HTMLElement).closest('li[id]');
          if (li) escolher([...e.currentTarget.children].indexOf(li));
        }}
      >
        {visiveis.length ? (
          visiveis.map((x, i) => (
            <li key={`${x.codigo}-${i}`} role="option" id={`${listaId}-${i}`} aria-selected={i === ativo}>
              {limpo(x.nome)}
            </li>
          ))
        ) : (
          <li className="vazio" role="option" aria-disabled="true" aria-selected={false}>
            Nada encontrado. Tente outro nome.
          </li>
        )}
      </ul>
      {erro && (
        <small id={`erro-${nome}`} className="campo-erro">
          {erro}
        </small>
      )}
    </div>
  );
}
