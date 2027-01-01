# Configurações do Let's Cook

Página onde cada pesquisador monta a configuração do jogo
[Let's Cook](https://github.com/cfrancisco/LetCook), e a pasta com as configurações publicadas.

- Página: https://cfrancisco.github.io/letscook-configuracoes/
- Link do participante: `https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1`
- Link de teste, só para pesquisadores: `https://cfrancisco.github.io/LetCook/?config=configuracao-exemplo-1&teste=1`.
  A tela inicial ganha o botão **Iniciar fase aleatória**, que vai direto a uma fase.

**Tudo aqui é público.** Não coloque dados nem nomes de participantes.

## Como publicar uma configuração

1. Na página, preencha os valores e clique em **Baixar o arquivo**. O nome sai pronto, como
   `configuracao-adriana-1.json`.
2. Coloque o arquivo na pasta `configuracoes/` deste repositório
   (**Add file > Upload files**).
3. O GitHub confere o arquivo e publica. Quando a configuração aparece na lista da página, o link
   já funciona.

Se um arquivo tiver problema, nada é publicado e a aba **Actions** diz o que corrigir.

Configuração que já foi usada com participantes não se edita: baixe outra com um número novo.

## O que tem em cada pasta

| Pasta | O que é |
|---|---|
| `configuracoes/` | Um arquivo por configuração publicada |
| `site/` | A página. `links.js` monta os links do jogo, `protocol.js` tem as regras do arquivo, `suggestion.js` sugere o tempo de corte, `outfits.js` sorteia as cores dos ajudantes novos e `padrao.json` é uma cópia do padrão do jogo |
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
