# Simulador em etapas — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O simulador vira um formulário em etapas (Carro → Financiamento → Seus dados) em que a etapa atual e o resultado ficam na tela sem a pessoa rolar.

**Architecture:** Validação por etapa em funções puras (`src/lib/etapas.ts`, testadas com `node --test`). O `Simulador` passa a ter o estado `etapa` (índice em `etapasVisiveis`) e `vendoResultado`, e mostra um bloco por vez dentro de um cartão `.sim-etapas`. A fase atual vai para `data-fase` no `<form>`, e o CSS decide o que aparece em cada largura. A gravação (`/api/lead`), a validação de contato e a fórmula não mudam.

**Tech Stack:** Next.js 15, React 19, TypeScript, CSS em `src/app/globals.css`, Node 22 (`npm test`), Playwright no scratchpad só para verificação.

**Spec:** `docs/superpowers/specs/2026-12-01-formulario-etapas-design.md`

## Global Constraints

- O projeto não é git: sem commits. Cada tarefa termina com `npm test && npm run typecheck && npm run lint` limpos.
- Não rodar `next build` nem `next dev` na pasta do projeto: há um servidor do usuário na porta 3000 usando `.next`. O build e o teste no navegador rodam numa cópia no scratchpad (`build-copia`, com `node_modules` em link simbólico).
- `src/lib/etapas.ts` não importa nada com o alias `@/`, segue o padrão de `contato.ts` e usa `import type` para tipos.
- Não muda: `/api/lead`, `lead.ts`, `contato.ts`, a mensagem do WhatsApp, a fórmula, a guarda contra clique repetido (`liberadoRef`) e a regra "qualquer alteração esconde a estimativa".
- Mensagens de erro por campo, exatas:
  - marca: `Escolha a marca na lista.`
  - modelo: `Escolha o modelo na lista.`
  - ano: `Escolha o ano.` (com a FIPE ainda buscando o valor: `Aguarde o valor da Tabela FIPE.`)
  - anoManual: `Informe o ano do carro (ex.: 2018).`
  - valor: `Informe o valor aproximado.`
  - km: `Informe a quilometragem.`
  - saldo: `Informe quanto falta pagar.`
  - parcela: `Informe o valor da parcela.`
  - faltam: `Informe quantas parcelas faltam.`
- Textos exatos:
  - mensagem do resultado antes da conclusão: `Termine de preencher as etapas para ver quanto sobra pra você.`
  - contador: `Etapa {n} de {total}`
  - botões: `Continuar`, `Voltar`, `Ver quanto sobra`, `Ajustar dados`
  - rótulos do indicador: `Carro`, `Financiamento`, `Seus dados`

## Review Focus

1. **FIPE ainda carregando quando a pessoa clica em Continuar na etapa 1:** não pode avançar. Mostra `Aguarde o valor da Tabela FIPE.` no campo do ano. Teste na Tarefa 1.
2. **FIPE falhou (modo manual):** a etapa 1 exige o ano e o valor digitados, mas não exige marca nem modelo da lista. Teste na Tarefa 1.
3. **Ajustar dados → mudar nada → Ver quanto sobra:** volta ao resultado **sem** um novo `POST`. Mudar um campo e concluir de novo gera exatamente um `POST`. Verificação no navegador na Tarefa 2.
4. **Enter num campo:** avança a etapa (ou envia, na última) em vez de fazer nada ou recarregar a página. Verificação no navegador na Tarefa 2.
5. **Celular de 390×700:** a etapa 3 inteira, com o botão, cabe entre o cabeçalho fixo e o rodapé da tela depois da troca de etapa. Verificação no navegador na Tarefa 3.

---

### Task 1: Validação por etapa

**Files:**
- Create: `src/lib/etapas.ts`
- Test: `src/lib/etapas.test.ts`

**Interfaces:**
- Produces:
  - `type Etapa = 'carro' | 'financiamento' | 'dados'`
  - `ROTULO_ETAPA: Record<Etapa, string>` = `{ carro: 'Carro', financiamento: 'Financiamento', dados: 'Seus dados' }`
  - `etapasVisiveis(simAtivo: boolean): Etapa[]`: `['carro','financiamento','dados']`, ou `['carro','dados']` quando o simulador está desligado
  - `type EntradaCarro = { manual: boolean; marca: boolean; modelo: boolean; ano: boolean; fipe: boolean; anoManual: number; valor: number; km: number }`
    (`marca`, `modelo` e `ano` dizem se o item foi escolhido na lista; `fipe` diz se o valor da FIPE já chegou)
  - `type CampoCarro = 'marca' | 'modelo' | 'ano' | 'anoManual' | 'valor' | 'km'`
  - `type ErrosCarro = Partial<Record<CampoCarro, string>>`
  - `validarCarro(e: EntradaCarro, anoMaximo: number): ErrosCarro`
  - `type EntradaDivida = { modo: 'saldo' | 'parcelas'; saldo: number; parcela: number; faltam: number }`
  - `type CampoDivida = 'saldo' | 'parcela' | 'faltam'`
  - `type ErrosDivida = Partial<Record<CampoDivida, string>>`
  - `validarDivida(e: EntradaDivida): ErrosDivida`

- [ ] **Step 1: Escrever os testes que falham** (`src/lib/etapas.test.ts`)

```ts
const base = { manual: false, marca: true, modelo: true, ano: true, fipe: true, anoManual: 0, valor: 0, km: 85000 };
test('etapasVisiveis pula o financiamento com simulador desligado', () => {
  assert.deepEqual(etapasVisiveis(true), ['carro', 'financiamento', 'dados']);
  assert.deepEqual(etapasVisiveis(false), ['carro', 'dados']);
});
test('validarCarro: FIPE completa e km passam', () => assert.deepEqual(validarCarro(base, 2027), {}));
test('validarCarro: nada escolhido', () => {
  assert.deepEqual(validarCarro({ ...base, marca: false, modelo: false, ano: false, fipe: false, km: 0 }, 2027), {
    marca: 'Escolha a marca na lista.', modelo: 'Escolha o modelo na lista.', ano: 'Escolha o ano.', km: 'Informe a quilometragem.',
  });
});
test('validarCarro: ano escolhido com FIPE carregando', () => {
  assert.deepEqual(validarCarro({ ...base, fipe: false }, 2027), { ano: 'Aguarde o valor da Tabela FIPE.' });
});
test('validarCarro: modo manual exige só ano e valor digitados', () => {
  const manual = { ...base, manual: true, marca: false, modelo: false, ano: false, fipe: false };
  assert.deepEqual(validarCarro({ ...manual, anoManual: 2018, valor: 50000 }, 2027), {});
  assert.deepEqual(validarCarro({ ...manual, anoManual: 1975, valor: 0 }, 2027), {
    anoManual: 'Informe o ano do carro (ex.: 2018).', valor: 'Informe o valor aproximado.',
  });
  assert.deepEqual(validarCarro({ ...manual, anoManual: 2028, valor: 1 }, 2027), { anoManual: 'Informe o ano do carro (ex.: 2018).' });
});
test('validarDivida por modo', () => {
  assert.deepEqual(validarDivida({ modo: 'saldo', saldo: 40000, parcela: 0, faltam: 0 }), {});
  assert.deepEqual(validarDivida({ modo: 'saldo', saldo: 0, parcela: 900, faltam: 24 }), { saldo: 'Informe quanto falta pagar.' });
  assert.deepEqual(validarDivida({ modo: 'parcelas', saldo: 0, parcela: 900, faltam: 24 }), {});
  assert.deepEqual(validarDivida({ modo: 'parcelas', saldo: 0, parcela: 0, faltam: 0 }), {
    parcela: 'Informe o valor da parcela.', faltam: 'Informe quantas parcelas faltam.',
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL, módulo `./etapas.ts` não encontrado.

- [ ] **Step 3: Implementar `src/lib/etapas.ts`**

O ano manual é válido entre 1980 e `anoMaximo`, como já faz `calcular()`. No modo FIPE, um modelo não escolhido não gera erro de ano: o ano só cobra depois que o modelo existe.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test && npm run typecheck`
Expected: PASS.

---

### Task 2: Etapas no Simulador (estado, navegação e markup)

**Files:**
- Modify: `src/components/simulador/Combo.tsx` (prop `erro`)
- Modify: `src/components/simulador/Simulador.tsx`

**Interfaces:**
- Consumes: tudo o que a Tarefa 1 produz.
- Produces, para a Tarefa 3 (o CSS):
  - `<form className="sim" data-fase={'etapas' | 'resultado' | 'encerrada'}>`;
  - `<div className="sim-etapas" ref={cartao}>`, que envolve:
    - `<ol className="sim-passos">`;
    - os três `fieldset.sim-bloco`;
    - `<div className="sim-resumo">`;
    - `<div className="sim-nav">`;
  - no cartão de resultado:
    - `<p className="res-etapa">`, dentro de `.res-vazio`;
    - `<button className="botao botao-fantasma res-ajustar">`, dentro de `.res-acoes`.
- `Combo` ganha a prop opcional `erro?: string`. Com ela, o input recebe `aria-invalid` e `aria-describedby="erro-{nome}"`, e aparece um `<small id="erro-{nome}" className="campo-erro">`.

- [ ] **Step 1: Estado e validação por etapa**

Novo estado:
- `useEstado(0)` para `etapa`, o índice em `etapasVisiveis(cfg.sim_ativo)`;
- `useState(false)` para `vendoResultado`;
- `useState<ErrosCarro>({})` e `useState<ErrosDivida>({})`.

Remover `erroCarro`, `faltasCarro` e o bloco `.sim-enviar`. Expor o valor de `liberado` (hoje é `[, setLiberado, liberadoRef]`).

Criar `entradaCarro(): EntradaCarro`, a partir de `st.current`, `manualHiddenRef` e `camposRef`. O modo manual é `!manualHiddenRef.current && !s.fipe`, igual ao de `calcular()`. Criar também `entradaDivida(): EntradaDivida`.

Ao editar um campo, limpar só o erro daquele campo:
- `digitar` limpa as chaves `km`, `valor`, `anoManual`, `saldo`, `parcela` e `faltam`;
- os combos limpam `marca` e `modelo`;
- o ano limpa `ano`.

- [ ] **Step 2: Navegação**

`avancar(e: React.FormEvent)` é o `onSubmit` do form. Por isso, Enter num campo avança.
- Valida a etapa atual: `validarCarro(entradaCarro(), anoAtual + 1)`, `validarDivida(entradaDivida())` ou `validarContato`.
- Com erro: grava os erros e coloca o foco no primeiro campo inválido. Os ids ficam numa tabela local, de `marca` → `f-marca` até `faltam` → `f-faltam`, mais os ids de contato que já existem.
- Sem erro, numa etapa que não é a última: `irPara(etapa + 1)`.
- Sem erro, na última etapa: `concluir()`.

`concluir()`:
- se `liberadoRef.current` já é `true`, só faz `setVendoResultado(true)`, **sem** `POST`;
- senão, faz o que `verQuantoSobra` fazia hoje (`setLiberado(true)`, `calcular()`, `POST` com `keepalive` e `evento('lead_enviado')`), depois `setVendoResultado(true)`;
- em seguida chama `mostrarCartao()`.

As outras funções:
- `irPara(i)`: muda a etapa, chama `mostrarCartao()` e coloca o foco no `fieldset` da nova etapa (`tabIndex={-1}`).
- `voltar()`: `irPara(etapa - 1)`.
- `ajustar()`: `setVendoResultado(false)` e `irPara(0)`.
- `mostrarCartao()`: num `requestAnimationFrame`, se o topo do `cartao` estiver acima de `--topo` ou o fundo passar de `innerHeight`, chama `cartao.scrollIntoView({ block: 'start', behavior: movimento.current ? 'smooth' : 'auto' })`. O CSS dá ao cartão um `scroll-margin-top`.
  - Se a rolagem suave da página (Lenis) atrapalhar no teste, trocar por `'auto'` e registrar a decisão.
- No celular, o resultado aparece no lugar do cartão de etapas. Por isso, em `concluir()` a função `mostrarCartao()` mira o cartão de resultado (`res.current`) quando `innerWidth < 960`.

`invalidar()` continua igual. Ele **não** tira a pessoa da etapa em que está: mudar um campo só esconde a estimativa.

- [ ] **Step 3: Markup**

Dentro do `<form className="sim" data-fase=…>`, primeiro vem o `<div className="sim-etapas">`, com `hidden` quando `estado === 'encerrada'`:
- **Indicador:** `<ol className="sim-passos">`, um `<li>` por etapa visível.
  - Cada `<li>` traz um botão com o número e o `ROTULO_ETAPA`, com `aria-current="step"` na etapa atual.
  - Os botões das etapas anteriores à atual chamam `irPara(i)`. Os das seguintes ficam `disabled`.
- **Os três `fieldset` existentes:** cada um com `hidden={etapaAtual !== '<etapa>'}` e `tabIndex={-1}`.
  - Erro por campo, no padrão de contato (`aria-invalid`, `aria-describedby` e `small.campo-erro`), em: ano (select), km, ano manual, valor, saldo, parcela e faltam.
  - Os combos de marca e modelo recebem `erro={errosCarro.marca}` e `erro={errosCarro.modelo}`.
- **`<div className="sim-resumo" hidden={!vendoResultado}>`:**
  - título `Simulação enviada`;
  - uma lista curta: `nomeCarro()`, o ano, a km formatada (`85.000 km`), a dívida com `brl()` (só com o simulador ligado) e o nome da pessoa;
  - o botão `Ajustar dados`.
- **`<div className="sim-nav" hidden={vendoResultado}>`:**
  - `Voltar` (`type="button"`, `botao-fantasma`), só a partir da segunda etapa;
  - `Continuar` (`type="submit"`) ou, na última etapa, `Ver quanto sobra`.

Quando `vendoResultado` é verdadeiro, os fieldsets ficam escondidos e só o resumo aparece.

`data-fase` vale `'encerrada'` se `estado === 'encerrada'`, `'resultado'` se `vendoResultado` é verdadeiro e `'etapas'` nos outros casos.

No cartão de resultado:
- `.res-vazio` mostra `Termine de preencher as etapas para ver quanto sobra pra você.` e `<p className="res-etapa">Etapa {etapa+1} de {total}</p>`;
- `.res-acoes` ganha um terceiro botão, `Ajustar dados` (`res-ajustar`), que chama `ajustar()`.

Remover o `<div className="sim-enviar">`.

- [ ] **Step 4: Verificação**

Run: `npm test && npm run typecheck && npm run lint`, depois o build e o `next start` na cópia do scratchpad, com o webhook falso.

Expected, num script Playwright em 1280×900:
- na etapa 1 vazia, Continuar mostra os 4 erros por campo e não avança;
- com o carro preenchido, Enter no campo de km avança para a etapa 2;
- Voltar mantém os valores;
- na etapa 3, Ver quanto sobra gera **1** `POST` e mostra o resultado e o resumo;
- Ajustar dados → etapa 3 → Ver quanto sobra, sem mudar nada, gera **0** `POST` novos;
- Ajustar dados → mudar a km → concluir gera exatamente **1** `POST` novo;
- o link do WhatsApp continua sem dados de contato.

---

### Task 3: Layout por largura

**Files:**
- Modify: `src/app/globals.css` (bloco `.sim`, linhas ~177-270)

**Interfaces:**
- Consumes: as classes e o `data-fase` que a Tarefa 2 produz.

- [ ] **Step 1: CSS**

**Base (celular):**
- `.sim-etapas`: cartão com o mesmo fundo e borda de `.sim-bloco`, `display: grid`, `gap: 14px` e `scroll-margin-top: calc(var(--topo) + 12px)`. Os `fieldset` dentro dele perdem o fundo, a borda e o padding próprios.
- `.sim-passos`: linha com 3 itens, com o número num círculo e o rótulo em 13px. O item atual fica em `var(--color-green)` e os seguintes ficam apagados.
- `.sim-nav`: grid com `Voltar` e o botão principal, que ocupa o espaço restante.
- `.sim-resumo`: lista em 15px, na cor `var(--color-txt-2)`.
- `.sim-resultado`: `scroll-margin-top` igual ao do cartão. Fica escondido com `data-fase="etapas"` e aparece com `resultado` e `encerrada`.
- Com `data-fase="resultado"`, o `.sim-etapas` fica escondido.
- `.res-ajustar` aparece abaixo de 960px.
- `.res-etapa`: 13px, na cor `var(--color-txt-3)`.
- **Compacto:** dentro de `.sim-etapas`, `input` e `select` com `min-height: 50px`, `.campo` com `gap: 6px` e padding do cartão de 18px.

**A partir de 960px:**
- `.sim` em duas colunas, `.sim-etapas` na coluna 1 e `.sim-resultado` na coluna 2, linha 1, `sticky` como hoje.
- `.sim-resultado` sempre visível, e `.sim-etapas` visível também com `data-fase="resultado"`.
- `.res-ajustar` escondido.
- Remover as regras de `.sim-enviar` e o `grid-row: 1/5`.

- [ ] **Step 2: Verificação**

Run: `npm test && npm run typecheck && npm run lint`, o build na cópia e o script Playwright.

Expected:
- **390×700:**
  - em cada etapa, depois de avançar, o cartão inteiro, com o botão principal, fica entre `--topo` e `innerHeight`;
  - na etapa 3, o mesmo com os 5 campos e o consentimento;
  - o cartão de resultado só aparece depois de concluir, e quando aparece fica na tela;
  - não há rolagem horizontal.
- **1280×900:** o cartão de etapas e o de resultado ficam lado a lado, e o de resultado mostra a mensagem e `Etapa 2 de 3` na etapa 2.
- Capturas das duas larguras conferidas a olho.
