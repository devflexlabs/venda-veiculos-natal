'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { carregarConfig, dataFimPorExtenso, PADRAO, textoContagem, type ChaveTexto, type Config } from '@/lib/config';

const Ctx = createContext<Config>(PADRAO);

/** Começa com PADRAO (já no HTML do servidor) e aplica /api/config quando (e se) responder. */
export function ConfigProvider({ children }: { children: ReactNode }) {
  const [cfg, setCfg] = useState<Config>(PADRAO);
  useEffect(() => {
    let vivo = true;
    carregarConfig().then((c) => vivo && setCfg(c));
    if (new URLSearchParams(location.search).get('revisao') === '1') document.documentElement.classList.add('revisao');
    return () => {
      vivo = false;
    };
  }, []);
  return <Ctx.Provider value={cfg}>{children}</Ctx.Provider>;
}

export const useConfig = () => useContext(Ctx);

/** Texto editável pelo painel (antigo `data-cfg`): só substitui se vier uma string não vazia. */
export function CfgTexto({ k, children = null }: { k: ChaveTexto; children?: ReactNode }) {
  const v = useConfig()[k];
  return <>{typeof v === 'string' && v ? v : children}</>;
}

/** "31 de dezembro" (antigo `data-data-fim`). */
export function DataFim() {
  const { data_limite } = useConfig();
  return <>{dataFimPorExtenso(data_limite) ?? '31 de dezembro'}</>;
}

/** Contagem regressiva (antigo `data-contagem`): vazia no HTML do servidor, atualizada a cada minuto. */
export function Contagem({ as: Tag = 'span', className }: { as?: 'span' | 'p'; className?: string }) {
  const { data_limite } = useConfig();
  const [txt, setTxt] = useState('');
  useEffect(() => {
    const atualizar = () => setTxt(textoContagem(data_limite));
    atualizar();
    const id = setInterval(atualizar, 60e3);
    return () => clearInterval(id);
  }, [data_limite]);
  return <Tag className={className}>{txt}</Tag>;
}
