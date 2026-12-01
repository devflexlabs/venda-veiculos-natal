# Registro de leads do simulador — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O simulador passa a exigir nome, telefone, e-mail, CPF e consentimento; o botão "Ver quanto sobra" mostra a estimativa e grava a submissão numa planilha Google.

**Architecture:** Módulos puros em `src/lib` (máscaras e validação de contato; tipo `Lead`, validação do payload e linha da planilha; envio ao webhook com `fetch` injetável) testados com `node --test`. Uma rota `POST /api/lead` no Next liga isso ao Apps Script da planilha. O `Simulador` ganha o bloco "Seus dados", o botão de envio e a regra "estimativa só aparece depois do clique".

**Tech Stack:** Next.js 15 (App Router, route handler), React 19, TypeScript, Node 22 (`node --test --experimental-strip-types`), Google Apps Script.

**Spec:** `docs/superpowers/specs/2026-12-01-registro-leads-design.md`

## Global Constraints

- O projeto não é um repositório git: não há passo de commit. Cada tarefa termina com `npm run typecheck && npm run lint` limpos.
- Módulos testados pelo Node (`src/lib/contato.ts`, `src/lib/lead.ts`, `src/lib/lead-servidor.ts`) não usam o alias `@/`; importam entre si com extensão (`./contato.ts`) e usam `import type` para tipos. Ligar `"allowImportingTsExtensions": true` no `tsconfig.json` (já tem `noEmit`).
- A mensagem do WhatsApp não muda e nunca leva nome, telefone, e-mail ou CPF.
- Dados de contato nunca vão para `evento()`.
- `LEADS_WEBHOOK_URL` e `LEADS_WEBHOOK_SEGREDO` só existem no servidor (sem prefixo `NEXT_PUBLIC_`).
- Textos em português do Brasil, com acentos.
- Mensagens de erro de contato, exatas:
  - nome: `Informe seu nome.`
  - telefone: `Informe um telefone com DDD.`
  - email: `Informe um e-mail válido.`
  - cpf: `Confira o CPF.`
  - consentimento: `Para continuar, autorize o contato.`

## Review Focus

1. **CPF que começa com 0** (`012.345.678-90`): o zero precisa sobreviver à máscara, à validação e à planilha. Testes nas Tarefas 1 e 2.
2. **Nome ou e-mail começando com `=`, `+`, `-` ou `@`**: viraria fórmula na planilha. A linha escapa com `'` na frente. Teste na Tarefa 2.
3. **Apps Script respondendo HTML, `{ok:false}` ou estourando o tempo** (segredo errado, script não publicado): tratar como falha (502), nunca como sucesso. Testes na Tarefa 3.
4. **Clique duplo em "Ver quanto sobra" sem mudar nada**: não pode gravar duas linhas. Só um clique depois de alguma alteração grava de novo. Verificação manual na Tarefa 4.
5. **Telefone colado com `+55`** (`+55 (51) 99999-9999`): vira `(51) 99999-9999`. Um telefone de 11 dígitos com DDD 55 (Santa Maria/RS) não perde o DDD. Teste na Tarefa 1.

---

### Task 1: Máscaras e validação de contato

**Files:**
- Modify: `package.json` (script `test`)
- Modify: `tsconfig.json` (`allowImportingTsExtensions`)
- Create: `src/lib/contato.ts`
- Test: `src/lib/contato.test.ts`

**Interfaces:**
- Produces:
  - `type Contato = { nome: string; telefone: string; email: string; cpf: string; consentimento: boolean }`
  - `type ErrosContato = Partial<Record<keyof Contato, string>>`
  - `soDigitos(s: string): string` (mantém zeros à esquerda)
  - `mascaraTelefone(s: string): string` (`(51) 99999-9999` ou `(51) 3333-4444`, parcial enquanto digita)
  - `mascaraCpf(s: string): string` (`012.345.678-90`, parcial enquanto digita)
  - `telefoneValido(s: string): boolean`
  - `cpfValido(s: string): boolean`
  - `emailValido(s: string): boolean`
  - `validarContato(c: Contato): ErrosContato` (vazio `{}` quando tudo está certo)

- [ ] **Step 1: Configurar o runner**

Em `package.json`, script `"test": "node --experimental-strip-types --test 'src/lib/*.test.ts'"`. Em `tsconfig.json`, `"allowImportingTsExtensions": true`.

- [ ] **Step 2: Escrever os testes que falham** (`src/lib/contato.test.ts`, `node:test` + `node:assert/strict`)

```ts
test('mascaraTelefone formata celular, fixo e parcial', () => {
  assert.equal(mascaraTelefone('51999998888'), '(51) 99999-8888');
  assert.equal(mascaraTelefone('5133334444'), '(51) 3333-4444');
  assert.equal(mascaraTelefone('519'), '(51) 9');
  assert.equal(mascaraTelefone(''), '');
});
test('mascaraTelefone tira +55 só quando passa de 11 dígitos', () => {
  assert.equal(mascaraTelefone('+55 (51) 99999-8888'), '(51) 99999-8888');
  assert.equal(mascaraTelefone('55999998888'), '(55) 99999-8888');
  assert.equal(mascaraTelefone('519999988881234'), '(51) 99999-8888');
});
test('mascaraCpf mantém zero à esquerda e corta em 11 dígitos', () => {
  assert.equal(mascaraCpf('01234567890'), '012.345.678-90');
  assert.equal(mascaraCpf('0123'), '012.3');
  assert.equal(mascaraCpf('012345678901234'), '012.345.678-90');
});
test('cpfValido confere dígitos verificadores', () => {
  assert.equal(cpfValido('529.982.247-25'), true);
  assert.equal(cpfValido('012.345.678-90'), true);
  assert.equal(cpfValido('529.982.247-26'), false);
  assert.equal(cpfValido('111.111.111-11'), false);
  assert.equal(cpfValido('5299822472'), false);
});
test('telefoneValido exige DDD e celular com 9', () => {
  assert.equal(telefoneValido('(51) 99999-8888'), true);
  assert.equal(telefoneValido('(51) 3333-4444'), true);
  assert.equal(telefoneValido('(51) 89999-8888'), false);
  assert.equal(telefoneValido('(05) 3333-4444'), false);
  assert.equal(telefoneValido('9999-8888'), false);
});
test('emailValido', () => {
  assert.equal(emailValido(' Ana@Exemplo.com.br '), true);
  assert.equal(emailValido('ana@exemplo'), false);
  assert.equal(emailValido('ana exemplo.com'), false);
});
test('validarContato devolve as mensagens exatas', () => {
  assert.deepEqual(validarContato({ nome: ' ', telefone: '', email: 'x', cpf: '123', consentimento: false }), {
    nome: 'Informe seu nome.', telefone: 'Informe um telefone com DDD.', email: 'Informe um e-mail válido.',
    cpf: 'Confira o CPF.', consentimento: 'Para continuar, autorize o contato.',
  });
  assert.deepEqual(validarContato({ nome: 'Ana', telefone: '(51) 99999-8888', email: 'ana@exemplo.com', cpf: '529.982.247-25', consentimento: true }), {});
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL, módulo `./contato.ts` não encontrado.

- [ ] **Step 4: Implementar `src/lib/contato.ts`**

Regras que os testes não deixam óbvias:
- **Telefone:** pega os dígitos; se tiver mais de 11 e começar com `55`, tira o `55`; corta em 11. É válido com 10 ou 11 dígitos, DDD sem `0` em nenhuma das duas posições e, com 11 dígitos, o terceiro dígito igual a `9`.
- **CPF:** algoritmo padrão de módulo 11. Recusa os 11 dígitos iguais.
- **E-mail:** valida `trim()` contra `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
- **Nome:** válido com `trim().length >= 2`.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test && npm run typecheck`
Expected: todos os testes PASS e typecheck sem erro.

---

### Task 2: Tipo `Lead`, validação do payload e linha da planilha

**Files:**
- Create: `src/lib/lead.ts`
- Test: `src/lib/lead.test.ts`

**Interfaces:**
- Consumes: `soDigitos`, `mascaraTelefone`, `mascaraCpf`, `validarContato` de `./contato.ts`
- Produces:
  - ```ts
    type Lead = {
      nome: string; telefone: string; email: string; cpf: string; consentimento: true;
      marca: string; modelo: string; ano: string; km: number;
      valorCarro: number; origemValor: 'fipe' | 'manual'; mesFipe: string;
      modoDivida: 'saldo' | 'parcelas'; divida: number;
      sobraMin: number | null; sobraMax: number | null;
      resultado: 'positivo' | 'negativo' | 'qualifica';
      utm: { source: string; medium: string; campaign: string; content: string; term: string };
      pagina: string;
    };
    ```
  - `COLUNAS: readonly string[]`, exatamente: `['Data/hora','Nome','Telefone','E-mail','CPF','Marca','Modelo','Ano','Km','Valor do carro','Origem do valor','Mês FIPE','Modo da dívida','Dívida','Sobra mínima','Sobra máxima','Resultado','utm_source','utm_medium','utm_campaign','utm_content','utm_term','Página']`
  - `validarLead(x: unknown): { ok: true; lead: Lead } | { ok: false; erros: string[] }`
  - `linhaPlanilha(lead: Lead, agora: Date): (string | number)[]`, na ordem de `COLUNAS`

- [ ] **Step 1: Escrever os testes que falham** (`src/lib/lead.test.ts`)

Criar um `leadOk(): Lead` de exemplo com nome `Ana Souza`, telefone `51999998888`, e-mail `Ana@Exemplo.com`, CPF `01234567890`, carro `Fiat Argo 1.0`, ano `2020 Flex`, km `85000`, valor FIPE `60000`, dívida `40000`, faixa `11000` a `29000`, resultado `positivo`.

```ts
test('validarLead normaliza contato', () => {
  const r = validarLead(leadOk());
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.lead.telefone, '(51) 99999-8888');
    assert.equal(r.lead.cpf, '012.345.678-90');
    assert.equal(r.lead.email, 'ana@exemplo.com');
    assert.equal(r.lead.nome, 'Ana Souza');
  }
});
test('validarLead recusa contato inválido e sem consentimento', () => {
  const r = validarLead({ ...leadOk(), cpf: '123', consentimento: false });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.erros.sort(), ['Confira o CPF.', 'Para continuar, autorize o contato.']);
});
test('validarLead recusa formato errado', () => {
  for (const ruim of [null, 'x', { ...leadOk(), km: 'muito' }, { ...leadOk(), resultado: 'talvez' },
    { ...leadOk(), origemValor: 'chute' }, { ...leadOk(), nome: 'a'.repeat(201) }, { ...leadOk(), utm: null }]) {
    assert.equal(validarLead(ruim).ok, false);
  }
});
test('validarLead aceita simulador desligado', () => {
  assert.equal(validarLead({ ...leadOk(), divida: 0, sobraMin: null, sobraMax: null, resultado: 'qualifica' }).ok, true);
});
test('linhaPlanilha segue COLUNAS e o fuso de Brasília', () => {
  const r = validarLead(leadOk()); assert.ok(r.ok);
  const linha = linhaPlanilha(r.lead, new Date('2026-12-01T10:00:00Z'));
  assert.equal(linha.length, COLUNAS.length);
  assert.equal(linha[0], '01/12/2026, 07:00:00');
  assert.equal(linha[4], '012.345.678-90');
  assert.equal(linha[8], 85000);
  assert.equal(linha[14], 11000);
});
test('linhaPlanilha escapa o que viraria fórmula e troca null por vazio', () => {
  const r = validarLead({ ...leadOk(), nome: '=HYPERLINK("x")', modelo: '+Argo', sobraMin: null, sobraMax: null, resultado: 'qualifica' }); assert.ok(r.ok);
  const linha = linhaPlanilha(r.lead, new Date());
  assert.equal(linha[1], `'=HYPERLINK("x")`);
  assert.equal(linha[6], `'+Argo`);
  assert.equal(linha[14], '');
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL, módulo `./lead.ts` não encontrado.

- [ ] **Step 3: Implementar `src/lib/lead.ts`**

`validarLead` faz as seguintes checagens:
- cada campo de texto é `string` com no máximo 200 caracteres (`pagina` até 2000);
- números são finitos e `>= 0` (`sobraMin` e `sobraMax` podem ser negativos ou `null`);
- os enums batem com os valores do tipo;
- `utm` é um objeto com as 5 chaves em texto;
- os erros de contato vêm de `validarContato`.

Na saída, `nome` passa por `trim`, `email` por `trim` e minúsculas, e `telefone` e `cpf` saem com máscara. A data usa `Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' })`. Todo texto que começa com `=`, `+`, `-` ou `@` ganha `'` na frente.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test && npm run typecheck`
Expected: PASS.

---

### Task 3: Envio para a planilha (rota, Apps Script e instruções)

**Files:**
- Create: `src/lib/lead-servidor.ts`
- Test: `src/lib/lead-servidor.test.ts`
- Create: `src/app/api/lead/route.ts`
- Create: `apps-script/leads.gs`
- Create: `docs/leads-planilha.md`

**Interfaces:**
- Consumes: `validarLead`, `linhaPlanilha`, `COLUNAS` de `./lead.ts`
- Produces:
  - `type Ambiente = { url?: string; segredo?: string }`
  - `type Resposta = { status: number; corpo: { ok: true } | { ok: false; erro: 'invalido' | 'nao_configurado' | 'falha_planilha'; erros?: string[] } }`
  - `registrarLead(corpo: unknown, amb: Ambiente, enviar?: typeof fetch, agora?: Date): Promise<Resposta>`
  - `POST /api/lead`: recebe um `Lead` em JSON e devolve `Resposta.corpo` com `Resposta.status`
  - Contrato com o Apps Script: `POST` em JSON `{ segredo: string, cabecalho: string[], linha: (string|number)[] }`, que responde JSON `{ ok: true }` ou `{ ok: false, erro: string }`

- [ ] **Step 1: Escrever os testes que falham** (`src/lib/lead-servidor.test.ts`, com `enviar` falso que registra a chamada)

```ts
test('grava: 200 e manda segredo, cabeçalho e linha', async () => {
  let enviado: any;
  const enviar = async (_u: any, init: any) => { enviado = JSON.parse(init.body); return Response.json({ ok: true }); };
  const r = await registrarLead(leadOk(), { url: 'https://script.exemplo/exec', segredo: 's3' }, enviar as typeof fetch);
  assert.deepEqual(r, { status: 200, corpo: { ok: true } });
  assert.equal(enviado.segredo, 's3');
  assert.deepEqual(enviado.cabecalho, [...COLUNAS]);
  assert.equal(enviado.linha.length, COLUNAS.length);
});
test('payload inválido: 400 sem chamar a planilha', async () => { /* enviar que falha o teste se chamado; espera status 400, erro 'invalido', erros não vazio */ });
test('sem URL ou segredo: 500 nao_configurado', async () => { /* amb {} → status 500, erro 'nao_configurado' */ });
test('planilha responde HTML, {ok:false}, status 500 ou lança: 502 falha_planilha', async () => {
  for (const enviar of [
    async () => new Response('<html>erro</html>', { status: 200 }),
    async () => Response.json({ ok: false, erro: 'segredo' }),
    async () => new Response('x', { status: 500 }),
    async () => { throw new Error('timeout'); },
  ]) {
    const r = await registrarLead(leadOk(), { url: 'u', segredo: 's' }, enviar as typeof fetch);
    assert.deepEqual(r, { status: 502, corpo: { ok: false, erro: 'falha_planilha' } });
  }
});
```

Usar o mesmo `leadOk()` da Tarefa 2, copiado para este arquivo.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL, módulo `./lead-servidor.ts` não encontrado.

- [ ] **Step 3: Implementar `registrarLead`**

Usa `AbortSignal.timeout(10000)` no envio. As falhas (`nao_configurado` e `falha_planilha`) vão para `console.error` com o motivo, **sem** os dados de contato.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Criar a rota `src/app/api/lead/route.ts`**

`export async function POST(req: Request)`: lê `req.json()` (JSON inválido conta como `null`), chama `registrarLead` com `process.env.LEADS_WEBHOOK_URL` e `process.env.LEADS_WEBHOOK_SEGREDO`, e devolve `Response.json(r.corpo, { status: r.status })`.

- [ ] **Step 6: Escrever `apps-script/leads.gs` e `docs/leads-planilha.md`**

`doPost(e)` funciona assim:
- lê `JSON.parse(e.postData.contents)`;
- compara `segredo` com `PropertiesService.getScriptProperties().getProperty('SEGREDO')` e, se não bater, devolve `{ok:false, erro:'segredo'}`;
- usa `LockService.getScriptLock().waitLock(10000)`;
- escreve na aba `Leads`, criando a aba se não existir e gravando o `cabecalho` como primeira linha se ela estiver vazia;
- faz `appendRow(linha)`;
- responde com `ContentService` em JSON.

`docs/leads-planilha.md` explica, em passos numerados, como:
1. criar a planilha;
2. colar o script em Extensões › Apps Script;
3. definir a propriedade `SEGREDO`;
4. implantar como App da Web (executar como "eu", acesso "qualquer pessoa");
5. copiar a URL `/exec`;
6. criar `.env.local` com `LEADS_WEBHOOK_URL` e `LEADS_WEBHOOK_SEGREDO` e configurar as mesmas variáveis na hospedagem;
7. restringir o compartilhamento da planilha a quem atende os leads.

- [ ] **Step 7: Verificar a rota com o servidor**

Run: `npm run typecheck && npm run lint`, depois `npm run dev` e:
`curl -s -X POST localhost:3000/api/lead -H 'content-type: application/json' -d '{}'`
Expected: `{"ok":false,"erro":"invalido",...}` com status 400. Sem `.env.local`, um payload válido devolve `nao_configurado` (500).

---

### Task 4: Formulário com "Seus dados" e o botão "Ver quanto sobra"

**Files:**
- Modify: `src/components/simulador/Simulador.tsx`
- Modify: `src/app/globals.css` (bloco `.sim`, linhas ~177-260)
- Modify: `src/components/secoes/Final.tsx:35-38` (pergunta frequente)

**Interfaces:**
- Consumes:
  - `Contato`, `ErrosContato`, `mascaraTelefone`, `mascaraCpf` e `validarContato` de `@/lib/contato`
  - `type Lead` de `@/lib/lead`
  - `POST /api/lead`
- Produces: nada que outras tarefas usem.

- [ ] **Step 1: Estado e regra de liberação**

Em `Simulador`, criar:
- `useEstado<Contato>` iniciando vazio, com `consentimento: false`;
- `useState<ErrosContato>({})`;
- `useState('')` para o erro do carro;
- `useEstado(false)` chamado `liberado`;
- `useRef<{ resultado: Lead['resultado']; sobraMin: number | null; sobraMax: number | null } | null>(null)` chamado `resumo`.

Em `calcular()`, logo depois do bloco `encerrada()`: se `!liberadoRef.current`, chama `mostrar('vazio')`, `habilitar(false)`, zera `resumo` e retorna. Nos ramos `qualifica`, `negativo` e `ok`, preenche `resumo` com:
- `positivo`: `min` e `max` arredondados;
- `negativo`: `sMin` e `sMax` arredondados;
- `qualifica`: `null` e `null`.

Toda alteração de campo chama `setLiberado(false)` antes do recálculo. Isso vale para `digitar`, `aoEscolherMarca`, `aoEscolherModelo`, `aoMudarAno`, a troca de modo e os campos de contato.

- [ ] **Step 2: Bloco "Seus dados"**

Um `<fieldset className="sim-bloco">` depois de "Seu financiamento", com a legenda "Seus dados" e o ícone `conversa`. Os campos são:
- **Nome:** `type="text"`, `autoComplete="name"`, `maxLength={120}`.
- **Telefone:** `type="tel"`, `inputMode="numeric"`, `autoComplete="tel"`, placeholder `(51) 99999-9999`, com `mascaraTelefone`.
- **E-mail:** `type="email"`, `autoComplete="email"`, `maxLength={120}`.
- **CPF:** `type="text"`, `inputMode="numeric"`, placeholder `000.000.000-00`, com `mascaraCpf`.
- **Caixa de marcar:** texto `Autorizo a FLEX a guardar estes dados e entrar em contato comigo sobre a campanha.`

Telefone e e-mail ficam lado a lado em `.duas`. Cada campo com erro recebe `aria-invalid` e um `<small className="campo-erro">` ligado por `aria-describedby`. O fieldset fica `hidden` quando `estado === 'encerrada'`.

- [ ] **Step 3: Botão e envio**

O `<form>` passa a ter `onSubmit` chamando `verQuantoSobra`, com `preventDefault`. Logo depois do novo fieldset, fora do painel de resultado, vem `<div className="sim-enviar">` com:
- o botão `type="submit"`, classe `botao botao-grande`, texto "Ver quanto sobra";
- o erro do carro num `<p role="alert">`.

O div fica `hidden` quando `estado === 'encerrada'`.

`verQuantoSobra()` funciona assim:
1. Se `liberadoRef.current` já é `true`, não faz nada. É isso que impede o clique duplo de gravar duas linhas.
2. Monta a lista do que falta no carro:
   - `"o carro"`: sem modelo e ano da FIPE e, no modo manual, sem ano entre 1980 e o ano que vem ou sem valor;
   - `"a quilometragem"`: km igual a 0;
   - `"o financiamento"`: com `cfg.sim_ativo` ligado, quando `divida()` dá 0.
3. Se faltar algo, mostra `Falta preencher: ${lista.join(', ')}.`.
4. Roda `validarContato` e mostra os erros de contato.
5. Se houver qualquer erro, coloca o foco no primeiro campo inválido e para.
6. Sem erros: `setLiberado(true)` e `calcular()`. A animação e o confete passam a acontecer aqui.
7. Em seguida, sem esperar, faz `fetch('/api/lead', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) }).catch(() => {})`.

O `lead` é montado assim:
- `marca` e `modelo` vêm de `nomeCarro()`, separados entre marca e modelo;
- `ano` é o texto da opção escolhida (ex.: `2020 Flex`) ou o ano digitado no modo manual;
- `valorCarro` e `origemValor` vêm de `st.current.fipe` ou de `campos.valor`;
- `mesFipe` vem de `st.current.mes`;
- `divida` vem de `divida()` (0 com o simulador desligado);
- o resto vem de `resumo`;
- a `utm` sai de `location.search`, com `''` para as que faltam;
- `pagina` é `location.href`.

Também dispara `evento('lead_enviado')`, sem nenhum dado.

- [ ] **Step 4: Textos**

- O estado vazio do resultado passa a dizer `Preencha os campos e toque em "Ver quanto sobra". A estimativa aparece aqui.`
- A frase abaixo do título (`Simulador.tsx:371`) passa a ser `Leva um minuto. A Tabela FIPE entra como referência do valor do carro. Seus dados ficam com a FLEX, só para um consultor falar com você sobre a campanha.`
- Em `Final.tsx`, a resposta de "Meus dados vão para algum lugar?" passa a ser `Seu nome, telefone, e-mail e CPF ficam guardados com a FLEX, junto com a simulação, só para um consultor entrar em contato com você sobre a campanha. A mensagem do WhatsApp continua sendo você quem envia.`, com `revisar: true`.

- [ ] **Step 5: CSS**

- Estender o seletor `.sim input[type=text]` para `[type=tel]` e `[type=email]`.
- `.campo-erro`: 13px, `var(--color-coral)`.
- `.consentimento`: linha com a caixa de 22px e o texto em 14px, na cor `var(--color-txt-2)`.
- `.sim-enviar`: grid com `gap: 10px` e o botão com 100% de largura.
- A partir de 960px: `.sim-enviar { grid-column: 1 }`, e `.sim-resultado` passa de `grid-row: 1/3` para `grid-row: 1/5`, para continuar ao lado dos três blocos e do botão.

- [ ] **Step 6: Verificação**

Run: `npm test && npm run typecheck && npm run lint && npm run build`
Expected: tudo sem erro.

Depois, com `npm run dev`, conferir no navegador, em tela larga e estreita (≤ 400px):
- com tudo vazio, o clique mostra `Falta preencher: o carro, a quilometragem, o financiamento.` e os cinco erros de contato;
- com tudo certo, a estimativa aparece, o botão do WhatsApp fica ativo e o painel Network mostra **um** `POST /api/lead`;
- um segundo clique sem mudar nada não gera outro `POST`;
- mudar a km esconde a estimativa e desativa o WhatsApp, e o novo clique gera um novo `POST`;
- o link do WhatsApp não contém nome, telefone, e-mail nem CPF;
- com `.env.local` apontando para uma planilha de teste, a linha aparece com o CPF começando em 0, se for o caso.
