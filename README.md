# Configurações do Let's Cook

Página onde cada pesquisador monta e publica a configuração do jogo
[Let's Cook](https://github.com/cfrancisco/LetCook). As publicadas ficam no servidor dos resultados.

- Página: https://cfrancisco.github.io/letscook-configuracoes/
- Link do participante: `https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1`
- Link de teste, só para pesquisadores: `https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1&teste=1`.
  A tela inicial ganha o botão **Iniciar fase aleatória**, que vai direto a uma fase, e a sessão inteira é gravada como teste.

**Tudo aqui é público.** Não coloque dados nem nomes de participantes.

## Como publicar uma configuração

A página abre com duas caixas: **Pegar link ou testar uma configuração pronta** e **Criar nova configuração**.

1. Em **Criar nova configuração**, siga os 5 passos: carregar de onde partir, nome, ajudantes, mudanças no
   ambiente e fases. **Testar antes de publicar** abre o jogo com o que está na tela, sem
   senha e sem salvar arquivo. Só funciona naquele navegador, e os resultados saem marcados como teste.
2. Clique em **Publicar** e digite a sua senha de pesquisador, a mesma que baixa os resultados.
3. Copie o link do participante e o de teste, que já funcionam. Depois, os dois ficam em **Pegar link ou
   testar uma configuração pronta**.

Configuração publicada não muda e não é apagada. Ao mudar um valor de uma já publicada, a página passa
para o número seguinte. As regras e os motivos estão em
[`contracts/servidor.md`](https://github.com/cfrancisco/LetCook/blob/master/specs/001-config-geral-pesquisa/contracts/servidor.md).

## O que tem em cada pasta

| Pasta | O que é |
|---|---|
| `configuracoes/` | As publicadas pelo GitHub, antes do servidor. Foram copiadas para ele, e nada novo entra aqui |
| `site/` | A página. `links.js` monta os links do jogo, `draft.js` deixa o rascunho para o jogo abrir, `server.js` fala com o servidor, `protocol.js` tem as regras do arquivo, `suggestion.js` sugere o tempo de corte, `outfits.js` sorteia as cores dos ajudantes novos e `padrao.json` é uma cópia do padrão do jogo |
| `scripts/check.mjs` | Confere os arquivos e gera a lista que a página mostra |
| `tests/` | Testes das regras: `node --test` |

As regras são as de `ProtocolReader.cs`, no jogo, descritas em
[`contracts/protocol.md`](https://github.com/cfrancisco/LetCook/blob/master/specs/001-config-geral-pesquisa/contracts/protocol.md).
Quando elas mudarem lá, mude `site/protocol.js` e `site/padrao.json` aqui. O jogo confere tudo de
novo ao abrir, então uma diferença entre os dois nunca vira uma sessão com valores errados.

Para abrir a página no seu computador:

```sh
cp -R site _site && node scripts/check.mjs --publish _site/configuracoes
npx serve _site
```

## Visual

As cores, a fonte dos títulos e os botões seguem as telas do jogo. As cores ficam no começo de
`site/style.css`.

- **Fontes:** Boogaloo e Atkinson Hyperlegible Next, licença OFL (`site/fontes/`).
- **Desenhos** (`site/imagens/`): recortados de `Assets/Art/UI/UndercookedIcons1.png`, do jogo. São do
  Undercooked, de Dalton Lima, licença MIT (`site/imagens/LICENSE-undercooked.txt`).
- **Foto dos ajudantes** (`site/imagens/ajudantes.webp`): tirada no jogo, com os 5 dele embaixo e 5 novos em cima.
