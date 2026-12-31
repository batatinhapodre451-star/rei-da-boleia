# Rei da Boleia

**[Jogar agora](https://batatinhapodre451-star.github.io/rei-da-boleia/)**, no computador ou no celular deitado. Nesse link a carreira fica salva no próprio navegador e o jogo é solo.

Simulador de caminhão em 3D que roda no navegador, ambientado no Brasil, na Argentina e no Chile. Inspirado no Euro Truck Simulator 2.

- Carreira: empresa, fretes compatíveis com o caminhão, garagem, concessionária, empréstimo e reputação
- 18 cidades e 240 km de estradas dirigíveis, com posto, pedágio, balança, aduana, trânsito e multas
- 12 caminhões, 7 tipos de carreta, física de conjunto articulado
- Dia e noite, nove climas, som e rádio sintetizados
- Panes, pneu furado, guincho, socorro mecânico e oficina
- Cansaço, habilidades, funcionários, garagens, conquistas e radares
- Seis câmeras (tecla C ou 1 a 6), modo foto (O), mapa grande (M) e todos os comandos no F1
- Multiplayer e empresa em sociedade

O que já entrou e o que vem depois está em `MELHORIAS.md`.

## Rodar no computador

Precisa do Node.js 22 e de internet (a biblioteca 3D e as fontes vêm da rede).

    npm start

Abra http://localhost:8080. Rodando assim, a carreira fica salva no navegador e o multiplayer fica desligado: ele depende do banco de dados e da sala em tempo real da página publicada no claude.ai.

## Código

`CONTRATO.md` explica os módulos. Caminhões, cargas, cidades, estradas e climas ficam em `js/data.js`. Os testes ficam em `tools/`:

    npm install
    node tools/test-state.js     # fretes e física
    node tools/test-progress.js  # habilidades, funcionários e prazos
    node tools/test-route.js     # GPS
    node tools/test-celular.mjs 8090 direcao  # iPhone 12 emulado (telas, direcao ou pe)
    node tools/trace.mjs         # dirige várias rotas sem gráfico
    node tools/play.mjs          # joga um frete inteiro (precisa do Playwright com Chromium)

## Créditos

Gráficos com [Three.js](https://github.com/mrdoob/three.js) (licença MIT). Fontes Oleo Script e Overpass, do Google Fonts.

Projeto de fã, sem vínculo com as fabricantes citadas nem com a SCS Software. Os nomes das marcas pertencem aos seus donos.

## Celular (em teste)

Num celular o jogo troca sozinho para volante, pedais e botões na tela, com gráficos leves e resolução que se ajusta ao aparelho. Jogue deitado. No computador nada muda. Para forçar ou desligar, use `?toque=1` ou `?toque=0` no endereço.
