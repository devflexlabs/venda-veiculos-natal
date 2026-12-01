# Registro de leads do simulador — design

Data: 2026-12-01 · Status: aprovado

## Intenção

Guardar, do lado da FLEX, cada submissão do simulador com os dados de contato da pessoa
(nome, telefone, e-mail, CPF), para que o time possa entrar em contato manualmente depois.
Hoje nada é registrado: o único "lead" é a mensagem de WhatsApp que a pessoa decide enviar.

## Objetivos

- Nome, telefone, e-mail e CPF passam a ser obrigatórios para concluir o formulário.
- Cada submissão vira uma linha numa planilha Google.
- O botão do WhatsApp continua igual: mesma mensagem de hoje, sem dados de contato.

## Não objetivos

- CRM, e-mail automático, painel de consulta.
- Mudar a cópia estática em `landing-page-natal/`.
- Mudar a fórmula da estimativa.

## Antiobjetivos

- A pessoa ficar travada porque a gravação falhou do nosso lado.
- Dados de contato (principalmente CPF) indo para o WhatsApp, para o navegador de terceiros ou
  para os eventos anônimos.
- A página continuar dizendo que nada sai do celular.

## Abordagens consideradas

| | Abordagem | Decisão |
|---|---|---|
| A | Planilha Google + Apps Script (Web App), alimentada por uma rota `/api/lead` no Next | **Escolhida**: menor esforço, sem conta ou chave nova, o time já usa planilha |
| B | Supabase (Postgres + editor de tabela) | Mais robusta, mas exige ferramenta nova; a rota `/api/lead` permite migrar depois |
| C | Reaproveitar a versão Cloudflare Workers + D1 (`/admin`) | Depende de código que não está neste projeto |
| — | Google Sheets API com conta de serviço | Mais configuração que A, sem ganho para esta campanha |

## Comportamento

1. Novo bloco **"Seus dados"** depois de "Seu financiamento": nome, telefone (máscara com DDD),
   e-mail, CPF (máscara) e a caixa obrigatória "Autorizo a FLEX a entrar em contato".
2. Novo botão **"Ver quanto sobra"**. A estimativa deixa de aparecer automaticamente:
   - o clique valida tudo (carro, km, dívida quando o simulador está ativo, dados de contato);
   - com erro, mostra a mensagem junto do campo e não envia;
   - sem erro, envia para `/api/lead` e mostra a estimativa;
   - se a gravação falhar, a estimativa aparece mesmo assim; o erro fica no log do servidor.
3. Se a pessoa mudar qualquer campo depois, a estimativa volta a ficar escondida até um novo
   clique. Cada clique grava uma linha nova.
4. "Tenho dúvidas" continua sempre disponível. "Enviar pelo WhatsApp" só aparece com a estimativa
   visível e manda a mesma mensagem de hoje.
5. Campanha encerrada: continua como hoje (mensagem de encerramento + WhatsApp de dúvida), sem
   exigir os dados.

## Rota `/api/lead`

- `POST` com JSON. Valida de novo: nome não vazio, telefone com 10 ou 11 dígitos, e-mail com
  formato válido, CPF com dígitos verificadores, consentimento `true`.
- Repassa para a URL do Apps Script em `LEADS_WEBHOOK_URL` (variável de ambiente, nunca exposta
  ao navegador), com um segredo compartilhado em `LEADS_WEBHOOK_SEGREDO` que o script confere.
- Sem `LEADS_WEBHOOK_URL` configurada, responde erro e registra no log (a página segue).

## Colunas da planilha

data/hora · nome · telefone · e-mail · CPF · marca · modelo · ano · km · valor do carro ·
origem do valor (FIPE/manual) · mês FIPE · modo da dívida (saldo/parcelas) · dívida ·
sobra mínima · sobra máxima · resultado (positivo/negativo/qualifica) · utm_source ·
utm_medium · utm_campaign · utm_content · utm_term · página

## LGPD e textos

- Caixa de consentimento obrigatória.
- Reescrever a frase sob o título do simulador e a resposta de "Meus dados vão para algum lugar?"
  para dizer que nome, contato e CPF são guardados pela FLEX para contato sobre a campanha.
- A planilha fica compartilhada só com quem atende os leads.

## O que fica para quem implementa

- Layout e estilos do bloco novo, seguindo os campos existentes (`.campo`, `.duas`).
- Texto exato das mensagens de erro.
- Código do Apps Script e instruções de publicação (em um arquivo de documentação no projeto).
