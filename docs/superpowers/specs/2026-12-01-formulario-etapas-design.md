# Simulador em etapas — design

Data: 2026-12-01 · Status: aprovado

## Intenção

Hoje o simulador é um formulário comprido: a pessoa rola para baixo para continuar preenchendo e depois rola de
volta para cima para ver o resultado. A meta é que **a etapa atual e o resultado caibam na tela sem rolar**, no
computador e no celular.

## Objetivos

- Três etapas: **1. Seu carro → 2. Seu financiamento → 3. Seus dados**. Ao concluir a etapa 3, o resultado aparece.
- Cada etapa cabe numa tela de celular de ~700px de altura (espaçamentos compactos).
- Ao trocar de etapa, o topo do cartão fica visível sem a pessoa rolar.

## Não objetivos

- Mudar campos, validação de contato, gravação na planilha (`/api/lead`) ou a fórmula da estimativa.
- Mudar a cópia estática em `landing-page-natal/`.

## Antiobjetivos

- A pessoa precisar rolar para achar o próximo campo, o botão de continuar ou o resultado.
- Perder o que já foi preenchido ao voltar uma etapa.
- Gravar linha na planilha sem a pessoa concluir a etapa 3.

## Abordagens consideradas

| | Abordagem | Decisão |
|---|---|---|
| A | Etapas à esquerda e cartão de resultado à direita no computador; no celular, o resultado substitui o cartão de etapas | **Escolhida** pelo usuário |
| B | Um cartão só, que vira o resultado no fim, igual em todas as larguras | Desperdiça metade da largura no computador e perde o painel com laço e barra |

## Comportamento

### Cartão de etapas

- Topo: indicador `1 Carro · 2 Financiamento · 3 Seus dados`, com a etapa atual em destaque. As etapas já
  concluídas são clicáveis (voltar); as futuras não.
- Mostra só a etapa atual (os blocos existentes `Seu carro`, `Seu financiamento`, `Seus dados`).
- Rodapé: `← Voltar` (a partir da etapa 2) e `Continuar →` (etapas 1 e 2) ou `Ver quanto sobra` (etapa 3).
- **Continuar** só avança com os campos da etapa certos. Com erro, a mensagem aparece **ao lado de cada campo**
  e o foco vai para o primeiro campo com erro.
  - Etapa 1: marca, modelo e ano escolhidos na lista e valor FIPE carregado (ou, sem FIPE, ano e valor
    digitados), e quilometragem.
  - Etapa 2: saldo devedor, ou valor da parcela e parcelas que faltam.
  - Etapa 3: as validações de contato atuais.
- **Ver quanto sobra**: grava a linha (como hoje) e mostra o resultado.
- Com o simulador desligado no painel (`sim_ativo = false`), a etapa do financiamento some e o indicador mostra
  duas etapas.
- Ao trocar de etapa: a página rola para que o topo do cartão fique logo abaixo do cabeçalho fixo (sem animação
  se a pessoa pediu movimento reduzido) e o foco vai para o título da etapa.

### Cartão de resultado

- **Computador (≥ 960px)**: fica sempre à direita.
  - Antes do resultado: `Termine de preencher as etapas para ver quanto sobra pra você.` e `Etapa X de 3`.
  - Depois: a estimativa como hoje (valores, barra, laço, WhatsApp, Tenho dúvidas).
  - Nesse momento, o cartão de etapas mostra um resumo do que foi enviado (carro, km, dívida, nome) e o botão
    `Ajustar dados`.
- **Celular**: o cartão de resultado só aparece depois da etapa 3, no lugar do cartão de etapas, com o botão
  `Ajustar dados` além do WhatsApp e do Tenho dúvidas.
- `Ajustar dados` volta para a etapa 1 com tudo preenchido. Mudar qualquer campo esconde a estimativa até a
  etapa 3 ser concluída de novo (e grava uma linha nova); concluir sem mudar nada só volta ao resultado.

### Campanha encerrada

Como hoje: o cartão de etapas não aparece e o cartão de resultado mostra a mensagem de encerramento.

## O que fica para quem implementa

- Estilo do indicador de etapas e dos botões Voltar/Continuar, seguindo os componentes existentes
  (`.botao`, `.botao-fantasma`, `.sim-bloco`).
- Texto exato das mensagens de erro por campo.
