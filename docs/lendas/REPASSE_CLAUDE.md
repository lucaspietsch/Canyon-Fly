# Repasse ao Claude — lendas da serra

A entrega completa está na branch **feat/lendas-tupa-anhanga**, derivada de **integracao/cidade-e-codex** em `401c7670c86b6cfe1e14da7dcad4319c066123cd`. As branches `feat/lendas-lobisomem`, `feat/lendas-gritador` e `feat/lendas-boitata` registram as etapas anteriores da entrega compartilhada.

## Conteúdo

- Controlador de chefões por JSON: quatro criaturas, fases, ataques anunciados, fraquezas, arena, fuga, libertação, derrota e barra de fúria.
- Roda de Causos com 19 relatos e Caderno de Lendas.
- Seis missões: O lobo voltou; Sete encruzilhadas antes do sol; A viração; Fogo na serra; A sombra branca; Trovão sobre o capão.
- Escolhas persistentes e recompensas, respeito e marca da mata, ofuscamento, clarões reduzidos, chuva, visagens e fogo-fátuo.
- Integração com o Gaudério existente, seus poderes e as balas de prata. Voo/velocidade de Pit e sons das dez aves vêm da base do Claude.

## Integração

1. Busque as branches remotas e compare a entrega completa com sua branch atual.
2. Integre os commits em uma branch de revisão. Os pontos mais propensos a conflito são `mundo/index.js`, o registro de missões, poderes de Gaudério e áudio.
3. Resolva os fontes primeiro. Rode `npm run build` em `t3d` para regenerar `data/chefoes/index.js`, o bundle e a versão no HTML; isso evita mesclar manualmente os bundles minificados.
4. Execute os testes abaixo e faça uma partida manual no perfil de qualidade baixa.
5. Depois da revisão, siga o processo de publicação que você já está conduzindo.

```sh
cd t3d
npm test
npm run build
node test/browser/chefoes-regressao.cjs
# Com a raiz servida por HTTP na porta 8065:
node test/browser/lendas-game.cjs
```

O executável do Chromium pode ser escolhido com `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. `GAME_URL` e `CAPTURE_OUT` permitem selecionar o servidor e a pasta dos prints.

## Verificação realizada

- **87 testes unitários passaram.**
- Os seis fluxos de missão chegaram ao fim pelo diretor real; também foram verificados os finais alternativos do Gritador, de Tupã e de Gaudério.
- Conferidos: recompensas, causos, salvamento das escolhas, cancelamento sem objetos/efeitos pendentes, preferência de brilho e preservação de G para Pit.
- Teste focado adicional: armas não reduzem a fúria do Boitatá; fogo causa dano dobrado em Gaudério lobo; perder a vida encerra o encontro; a tocha atordoa o selvagem por três segundos; os alvos são removidos ao terminar.
- Print do caderno em uma janela de **390 × 844**, além dos quatro chefões na floresta.

A automação controla os movimentos e os golpes para conferir o fluxo. Dificuldade, ritmo da escolta, direção de câmera e desempenho em aparelhos físicos precisam de avaliação jogando. O reflexo do banhado e a névoa são simplificados para reduzir custo. O guia detalha os NPCs equivalentes e os limites visuais desta versão.

## Guia e prints

- `docs/lendas/IMPLEMENTACAO.md`: arquitetura, arquivos, comandos e atalhos de teste.
- `docs/media/lendas/index.html`: galeria dos prints.
- `docs/lendas/VERIFICACAO.json`: resultados de integração.
- `docs/lendas/PEDIDO_*.txt`: os quatro pedidos originais preservados.
