# LP · Campanha de Natal "Venda do veículo para quitação" · Grupo FLEX

Página estática: HTML, CSS e JavaScript puros (módulos ES), sem build e sem framework.
Prévia no ar: https://natal-venda-veiculo-previa.vercel.app

## Estrutura

| Pasta / arquivo | O que é |
|---|---|
| `index.html` | a página inteira |
| `css/` | `tokens.css` (cores, tipos, espaçamentos) e `lp.css` |
| `js/lp.js` | entrada: lê a configuração, liga os módulos e monta o link do WhatsApp |
| `js/simulador.js` + `js/fipe.js` | simulador de quitação com a tabela FIPE |
| `js/historia.js`, `js/varal.js` | animações da rolagem e o varal de luzes |
| `vendor/` | GSAP, ScrollTrigger e Lenis (cópias locais, sem CDN) |
| `fonts/` | Poppins (woff2, servida localmente) |
| `img/`, `video/`, `audio/`, `data/` | logos, stickers, filme (8,9 MB), áudio e dados das animações |

## Para publicar

1. **Hospedar na raiz de um domínio ou subdomínio** (ex.: `natal.grupoflex.com.br`). Os caminhos começam com `/` (`/css/...`, `/data/...`), então a página não funciona aberta com dois cliques nem dentro de uma subpasta, a menos que os caminhos sejam ajustados.
2. **Tirar o modo prévia**:
   - remover `<meta name="robots" content="noindex, nofollow">` (linha 9 do `index.html`);
   - remover o aviso amarelo: o `<style>.previa-aviso…` (linha 18) e o `<div class="previa-aviso">` (linha 44).
3. **Preencher os valores reais** no objeto `PADRAO` de `js/lp.js`:
   - `whatsapp_numero`: hoje é `5551999999999` (provisório); trocar pelo número do bot e mudar `numero_provisorio` para `false`;
   - `ano_minimo` (2012) e `km_maximo` (180000): a linha de corte do veículo;
   - `fipe_venda_min` / `fipe_venda_max` (85–95% da FIPE) e `desconto_max` (30%): premissas do simulador, ainda provisórias;
   - `data_limite`: `2026-12-31T23:59:59-03:00`.
4. **Cache (opcional):** `max-age` longo para `fonts/`, `img/`, `video/`, `audio/` e `vendor/`.

## Chamadas externas

- `GET /api/config` e `POST /api/evento`: existem só na versão com painel (abaixo). **Sem servidor, as duas falham em silêncio** e a página usa os valores de `PADRAO`. Não precisa criar essas rotas para a página funcionar.
- `/api/fipe/...`: proxy com cache da versão com painel. Sem ele, `fipe.js` consulta direto a API pública `https://parallelum.com.br/fipe/api/v1/carros/` (libera CORS). Só trafegam marca, modelo e ano.
- **Privacidade:** nada do que a pessoa digita sai do navegador, a não ser a mensagem que ela mesma envia pelo WhatsApp.

## Versão com painel de administração (não incluída neste pacote)

Existe uma versão com painel `/admin`, para o time de Acordos mudar os parâmetros sem mexer no código. Ela roda em Cloudflare Workers + D1 e expõe `/api/config`, `/api/evento` e `/api/fipe`. Se quiserem usá-la, pedir o código-fonte completo ao Ignácio.
