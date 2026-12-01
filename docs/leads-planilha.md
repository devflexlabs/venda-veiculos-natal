# Planilha de leads do simulador

Cada clique em **"Ver quanto sobra"** com os dados certos grava uma linha numa planilha Google.
O caminho é: página → rota `/api/lead` (valida de novo) → Apps Script da planilha → aba `Leads`.

A planilha guarda nome, telefone, e-mail e CPF. **Compartilhe só com quem atende os leads.**

## Configuração (uma vez)

1. **Crie a planilha** no Google Drive da FLEX, por exemplo "Leads · Campanha de Natal". Não precisa criar abas nem
   cabeçalho: o script cria a aba `Leads` e o cabeçalho na primeira submissão.
2. **Cole o script.** Na planilha, abra *Extensões › Apps Script*, apague o conteúdo de `Código.gs` e cole o conteúdo
   de [`apps-script/leads.gs`](../apps-script/leads.gs). Salve.
3. **Defina o segredo.** No editor do Apps Script, abra *Configurações do projeto* (ícone de engrenagem) ›
   *Propriedades do script* › *Adicionar propriedade*:
   - Propriedade: `SEGREDO`
   - Valor: um texto longo e aleatório (por exemplo, o resultado de `openssl rand -hex 32`).
4. **Implante como App da Web.** *Implantar › Nova implantação › tipo App da Web*:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**

   Autorize o acesso quando o Google pedir. O segredo do passo 3 é o que impede outras pessoas de gravar linhas.
5. **Copie a URL** que termina em `/exec`.
6. **Configure as variáveis de ambiente** da landing page:
   - Para rodar localmente, crie `.env.local` na raiz do projeto (já está no `.gitignore`):

     ```
     LEADS_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
     LEADS_WEBHOOK_SEGREDO=o-mesmo-valor-do-passo-3
     ```

   - Na hospedagem (por exemplo, Vercel › Settings › Environment Variables), crie as mesmas duas variáveis e publique de
     novo.
7. **Restrinja o compartilhamento** da planilha às pessoas que atendem os leads.

## Testar

Com `npm run dev` e o `.env.local` configurado, preencha o simulador com um CPF válido de teste (ex.: `529.982.247-25`)
e clique em "Ver quanto sobra". A linha deve aparecer na aba `Leads` em poucos segundos.

## Se algo der errado

A estimativa aparece para a pessoa mesmo quando a gravação falha. O motivo fica no log do servidor, com o prefixo
`[lead]`:

| Log | Causa provável |
|---|---|
| `LEADS_WEBHOOK_URL ou LEADS_WEBHOOK_SEGREDO não configurados` | Variáveis de ambiente ausentes na hospedagem |
| `resposta inesperada da planilha: {"ok":false,"erro":"segredo"}` | `LEADS_WEBHOOK_SEGREDO` diferente da propriedade `SEGREDO` do script |
| `resposta inesperada da planilha: null` | URL errada, ou o script não foi implantado com acesso "Qualquer pessoa" |
| `status 4xx/5xx` ou `timeout` | Apps Script fora do ar ou lento; tente de novo |

**Mudou o script?** Use *Implantar › Gerenciar implantações › editar › Nova versão*, para manter a mesma URL.
