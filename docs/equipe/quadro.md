# Quadro da equipe Canyon Fly

Estado: **Primeira leva em andamento** (OK do Lucas em 29/12/2026). Branch de trabalho: `fix/estabilidade-e-planicie` (base `65fb06f`).

## Worktrees
- `isolation: worktree` nasce da branch padrão (`main`, `e2573c9`) e **não** contém o nosso trabalho. Provado em 29/12/2026.
- Método adotado: `git worktree add -b equipe/<agente>-<assunto> <pasta> fix/estabilidade-e-planicie`, seguido de `git merge-base --is-ancestor <base> HEAD`. Provado com duas worktrees.
- Worktree não leva alterações sem commit nem `node_modules`.

## Primeira leva
| # | Agente | Tarefa | Pastas | Estado |
|---|---|---|---|---|
| 1 | 22 caçador (depois 07 no vídeo) | Modo de teste, automação e gravação | `mundo/teste/`, `tools/jogar/`, `tools/video/` | em andamento |
| 2 | 03 terreno | Vértice do Fortaleza, etapa 4 e teste de todas as estradas | terreno, `t3d/test/eq-03-*` | em andamento |
| 3 | 08 rosto | Orelha, alargador, sobrancelhas e barba | `cabeca.mjs`, `rosto-pit.js` | em andamento |
| 4 | 15, 16, 17 e 18, um por vez | Conceitos dos chefões e robôs, sem código | `docs/equipe/conceitos/` | em andamento |

## Em espera
- `centro/ruas` (`a7e444a`): ruas do centro, falta revisar e integrar.
- Fazendas, animais, NPCs da tirolesa, voo D, habilidades e controles.

## Empréstimos desta leva
- 22 caçador: `t3d/src/mundo/index.js` (só a chamada do modo de teste).
- 08 rosto: `tools/pit-modelo/gera.mjs` (só partes da cabeça).

- 23 corretor: `mundo/lendas/{missoes,index,regras}.js`, `mundo/missoes/missoes.js` e `data/missoes/` (só a trava das missões).

## Pendências conhecidas
- Rosto do Pit salvo só como base, **não aprovado**. Teste de triângulos falha: 82.525 para o máximo de 60.000 (agente 08 reduz).

## Decisões do Lucas
- 29/12/2026: **Rastreador quadrúpede é o robô pequeno piloto.** Construção só depois da primeira leva.
- 29/12/2026: **Lobisomem é o chefão piloto.** Construção só depois da primeira leva (nesta leva, a Equipe D entrega apenas conceitos).

## Andamento
- 15 chefões: conceito **aprovado** na 2ª avaliação (8/8/8/8, `af39e1c`) e integrado. Falta o OK do Lucas nas decisões.
- 16 robôs pequenos: conceito **aprovado** na 2ª avaliação (8/8/8/8, `db7b582`) e integrado. Antes de programar: ajustar vida e trava de estágio do batedor; limite do enxame por salva = um quarto das peças.
- 23 corretor: missão que trava corrigida (`87c1071`), em avaliação. Reproduzida no jogo, com um 2º bloqueio: a tocha ficava dentro da capela.
- 17 robôs grandes: conceito em andamento.
- 18 combate: conceito em andamento. Fila vazia.
- 08 rosto: entregue (`227b09f`, 59.602 triângulos, testes 302/302), em avaliação. Falta o OK do Lucas.
- 22 modo de teste: 1º commit (`9606a23`); roteiros e gravador em andamento.

## Defeitos confirmados nas lutas (simulação, falta reproduzir no jogo)
- Investida e salto não ferem quem está no caminho (Lobisomem; mesma falha de investida no Gritador e no Anhangá).
- Lobisomem, fase 3: a luta termina em "fugiu", tanto ao segui-lo quanto no 7º marco dentro da arena.
- Seis mísseis no mesmo quadro contam como um acerto. O bote do Boitatá não avança.
- **PRIORIDADE (trava):** "O lobo voltou": a luta é recusada a partir de 1h (30 s de prazo contra 193 s de corrida) e a missão trava em vez de falhar (`missoes.js:60`, `missoes/missoes.js:93`). Confirmado por leitura e simulação parcial; reproduzir no jogo.
- Para o piloto: a fase não pode voltar quando o chefão se cura; provar a vitória na fase 3 a pé, com 600 e 900 de vida.

## Aguardando decisão do Lucas (não travam a leva)
- Robôs: patas da aranha (A ou B), magenta em toda a família, origem em 2071, borda da cidade à noite, só missão ou passeio livre.
- Chefões: marcos de poeira na arena, fogo-fátuo azul puro, grito azul do Gritador, drones apagando focos do Boitatá, forma humana do Anhangá.

## Erros a tratar (fora desta leva)
- Marcas e modelos de carro reais aparecem na mira do jogo e no código, contra a regra "sem marcas" (agente 05).
- Descida da tirolesa: o corpo que aparece não é o Pit novo; em investigação.

## Entregas em avaliação
- 03 vértice, etapa 4: `d474dc3` + `f2ab83c` (samambaias, ajuste do 04 aplicado pelo Gerente).
- 17 robôs grandes: `13cc09a`, só conceito.
- Decisão do Lucas pendente: zigue-zague nos primeiros 30 m da estrada.
- 23 "O lobo voltou" (`87c1071`): REPROVADO 1x (fidelidade 9, jogabilidade 6, erros 6, desempenho 9). A trava foi resolvida, mas o relógio fica preso fora de 1950 e há erros em série ao encerrar. De volta ao Corretor.
- A investigar: com Tupã, a tecla E dispara o poder em vez de avançar a conversa com Seu Honório.
- 23 "O lobo voltou": 2ª entrega `d233a3e` (relógio só para em 1950, sem erros em série), na fila do Supervisor.
- 23 tecla E (branch `equipe/23-tecla-e`): com poderes liberados no PC, o E vira ataque e a conversa não começa. Empréstimo ao 23: `mundo/index.js` só na função `tecla()`; o 22 mexe em outras linhas do mesmo arquivo.
- 18 combate: `79c2428`, em avaliação.
- 22 modo de teste: ENTREGUE (`9606a23` + `61528fb`), 18 roteiros, 14 passam. Aguarda o Supervisor. Lista de erros em `docs/equipe/erros/` nessa branch.
- 23 (2º Corretor, branch `equipe/23-erros-graves`, sobre a do 22): E1 vida NaN do Lobisomem, E2 Esc sem volta, E3 Viajar não fecha com toque. Empréstimos: `lendas/chefoes.js`, `andar.js`, `viagem.js`.
- Para depois: E4 pouso fora do limite (conferir após integrar o vértice), E5 cidade escura (06), E6 e E7 HUD (21), E8 pernas piscando no recebimento (12 e 22), placa com marca real na plataforma (05).
- 08 rosto `227b09f`: REPROVADO 1x (realismo 7, fidelidade 7, animação 5, desempenho 9, erros 5). Crânio cortado ao vestir a armadura, mosca isolada, sobrancelha em mancha, dentes de cima, bigode no sorriso. De volta ao 08.
- Tirolesa: o macacão azul é o cliente atendido, já era assim. Pit descendo seria tarefa nova; perguntar ao Lucas.
- 22 modo de teste: em avaliação.

## Decisões do Lucas (29/12)
- Robô grande piloto: BÍPEDE BLINDADO, construído só depois desta leva.
- Zigue-zague da saída do pátio: autorizado corrigir, compensando a distância para nada sair do lugar (03, branch `equipe/03-zigue-zague`, sobre a do vértice).
- Marca "urbia": remover do jogo.
- Tirolesa: o Pit também desce, com mais realismo, na cadeirinha da imagem que o Lucas vai enviar. Aguarda a imagem.
- Referência da cadeirinha recebida. Especificação em `docs/equipe/tarefas/pit-tirolesa.md`; começa quando o rosto passar.
- 03 vértice: REPROVADO 1x (realismo 6, fidelidade 9, jogabilidade 7, erros 6). Faixa de campo sobre a pista entre 55 e 75 m da saída; já existia. Corrige junto com o zigue-zague.
- 17 robôs grandes: REPROVADO 1x (realismo 9, fidelidade 9, animação 9, jogabilidade 8, desempenho 8, erros 6). Folga das árvores e quilometragem do colosso erradas. Volta ao 17 na próxima vaga; sem derrubar mata aprovada.
- Para depois: folgas da pista de até 1,86 m nos km 20,69 e 22,4; moitas em grade nos paredões (04).
- 01 marca Urbia: APROVADA (realismo 8, fidelidade 9, erros 8) e INTEGRADA; jogo aberto depois, sem erros.
- 23 "O lobo voltou" `d233a3e`: APROVADO (9, 9, 9, 9) e INTEGRADO; jogo aberto depois, sem erros.
- 23 tecla E `05eb0d5`: entregue, em avaliação.
- 18 combate `79c2428`: REPROVADO 1x (fidelidade 9, jogabilidade 7, erros 6, desempenho 8). Em correção.
- Para depois: recarregar a página no trajeto de "O lobo voltou" abandona a missão (13/23). Tocha repetida mata o Lobisomem sem ele reagir e golpes de chefão ignoram altura (18, no piloto).

## Situação atual (vale sobre as seções acima)
- Troca de máquina em 29/12: as branches `equipe/*` não enviadas se perderam e foram refeitas pelo histórico. Os hashes antigos (`d474dc3`, `227b09f`, `05eb0d5`, `9606a23`, `13cc09a`, `e07cc46`…) não existem mais. **Regra nova: push da branch do agente logo após cada commit.**
- 03 vértice, faixa de campo e zigue-zague (`dc563d0`): **APROVADO** na 2ª avaliação (8/8/8/9/8/8) e integrado.
- 23 tecla E (`771ec11`): **APROVADO** (8 em todas) e integrado. Ressalvas para um ajuste: perto do chefão, com "[Enter] Falar" na tela, o Enter deve falar e não golpear com a tocha; a dica deve dizer "[E ou Enter]" no chão e "[Enter]" no alto.
- 23 erros graves (`b736889`): **REPROVADO 1x** (jogabilidade 7, erros 5). Os três erros originais estão corrigidos; o Sair e Voltar trouxe três defeitos: Enter no trolley sai e volta no mesmo toque, tecla chega ao diálogo com o jogo pausado, som do voo não para. De volta ao Corretor.
- 08 rosto (`4e44584`) e 22 modo de teste (`f0037e4`): com o Supervisor.
- 18 combate (`174a200`): refeito, tempos recalculados; Lobisomem com prata em ~76 s (alvo 90) e batedor em 6 s (alvo 8 a 12), calibrar jogando. Aguarda o Supervisor.
- 17 robôs grandes (`e3ce06f`): texto e folha de volta; corrigindo o caminho do colosso.
- `centro/ruas` (`a7e444a`): perdida com a máquina, ainda não recuperada.
- Rosto: falta a comparação com as fotos do Lucas, que precisam ser reenviadas, e o OK final do Lucas.

## Erros abertos que já existiam
- Quem para no vão do cânion é levado até 3,2 km, para a estrada (E4).
- Manchas verde-limão ao sul do pátio, até 38 cm acima do piso; começo da pista cortado reto no asfalto (03).
- Ambulância some à vista, a uns 256 m do pátio (03).
- Degraus do relevo no km 20,69 e 22,4, até 1,26 m sobre a pista; o teste só avisa (03).
- No celular, os botões do mapa cobrem o texto de ajuda (21).
- "isReady" ao sair de 1950 para a cidade (23). E ataca na tela de viagem da missão 1 (23).
- 30/12: pedido novo, **Cânion Itaimbezinho** (`docs/equipe/tarefas/itaimbezinho.md`). Fase 0 (diagnóstico, sem alterar o jogo) com o 03 terreno. Nada é construído antes do OK do Lucas.
- 30/12: 18 combate (`174a200`): **APROVADO com ressalvas** (9/8/8/8) e integrado. Só documento. Antes de construir o Lobisomem: como o Pit a pé acerta o peito, a tecla H e o enxame atual na tabela, números do Pit por nível com meta de queda, ordem dos poderes novos. **OK do Lucas pendente:** limite de 6 de dano por segundo dos poderes antigos contra robôs e Lobisomem.
- 30/12: 23 Enter e dica (`66b50bf`): entregue, com o Supervisor. Depois de integrar o Sair e Voltar: `andar.js`, dica de portas e moradores passa a usar `teclasInteracao` (23). **Pergunta ao Lucas:** o HUD limpo esconde a dica das missões (`andar.js` 237, `missoes.js` 225); mostrar só ela, e só perto da interação?
- 30/12: 17 robôs grandes (`71e0c43`): **APROVADO** na 2ª avaliação (9/9/8/8/8) e integrado. Só conceito. Antes de construir o colosso: passada de 18 m, perna na curva do km 3,83, abertura para a pilada e sentido fixo da viga.
- 30/12: 18 combate, 2ª versão (`36060fe`): Pit não trava mais na fase 1 do Lobisomem; falta conferência do Supervisor junto com os números novos do 17. Recomendação: habilidades novas do Pit antes do Lobisomem.
- 30/12: 03 Itaimbezinho, Fase 0 pronta (`docs/equipe/diagnosticos/itaimbezinho/`). Nada mudou no jogo. **Espera as decisões e o OK do Lucas antes do PILOTO.**
- 30/12: 23 Enter e dica (`66b50bf`): **APROVADO** (9/9/9/9) e integrado; 349 de 350 testes (só o pit.glb, resolvido na branch do rosto) e jogo aberto sem erros. Resta citar o Enter em "Apague os focos com [E]" e "use E para se soltar" (23).
- 30/12: 17 robôs grandes, ajustes (`466dd1f`): **CONFIRMADO** e integrado.
- 30/12: 18 combate (`36060fe`): **devolvido** por um ponto: com o escudo, o Pit parado vence o Lobisomem pela saída de 45 s. A trava só deve soltar com 45 s e 3 golpes esquivados na fase.
- 30/12: 23 erros graves, Sair e Voltar (`e8cdb6b`): **APROVADO** na 2ª avaliação (9/9/9/8) e integrado; 369 de 370 testes (só o pit.glb) e jogo aberto sem erros. Resta (23): "Configurações" cobre o aviso de como fechar o menu em telas de até 1400 px; Esc com fala e Música juntas.
- 30/12: 18 combate (`2498abe`): **CONFIRMADO** e integrado. Parado com escudo não vence mais. **Os quatro conceitos da leva estão fechados.** Na construção do Lobisomem: aviso "[H] agora" com o peito aberto, com teste.
- 30/12: 23 ajustes (`2b95afe`): entregue, com o Supervisor. Achado antigo: o **editor completo quebra ao abrir** (`cenario.js:684`), em correção na branch `equipe/23-editor`, junto com o "isReady" ao sair de 1950.
- 30/12: 08 rosto (`4e44584`): **APROVADO com ressalvas** (8/8/8/8/9/8) e integrado; 370 de 370 testes. **Falta o OK final do Lucas** e a comparação com as fotos dele. Em correção (08): sobrancelhas que piscam em close longe da origem; pontinhos claros sob o queixo.
- 30/12: 22 modo de teste (`f0037e4`): **APROVADO** (9/8/8/9/8) e integrado, com o roteiro `habilidades` tirado de cima do marcador de missão; 377 de 377 testes. Desligado na versão publicada; o save real não muda.
- 30/12: E4, pouso longe (até 3,2 km ao pousar sobre o vão do cânion): com o Corretor, branch `equipe/23-pouso`.
- 30/12, regra do Lucas: **a cada passo completo, salvar no GitHub e enviar o HTML jogável para baixar.** Créditos no fim: **modo econômico**, um agente por vez, relatórios curtos.
- 30/12, OK do Lucas: **piloto do Itaimbezinho** (vértice até o km 0,8) com 300 m nas Andorinhas, KML completo como borda, trilhas 1:1 com chegada do Viajar no Mirante do Vértice, Perdizes nas Andorinhas e Preá na Véu da Noiva. Branch `equipe/03-itaimbezinho`.
- Pausados, salvos no GitHub: editor completo (`equipe/23-editor`, parcial: ao salvar longe do deck, peças ficam gravadas como ocultas), pouso longe (não começou), sobrancelhas em close (não começou), avaliação dos ajustes pequenos (`equipe/23-ajustes`), 18 roteiros.
- 30/12: 25 Topógrafo: Fase 0 do Fortaleza (Pico da Jararaca, recebimento, mata e campo, rios) em andamento. Pedido novo: **Cachoeira do Tigre Preto** (`docs/equipe/tarefas/cachoeira-tigre-preto.md`), Fase 0 com o mesmo agente; depois do OK do Lucas, rocha com o 25 e água com o 20.
- 30/12: 25 Topógrafo, Fase 0 do Fortaleza e do Tigre Preto prontas (`docs/equipe/diagnosticos/fortaleza-topografo.md`). **Esperam as decisões do Lucas.**
- 30/12: 03 piloto do Itaimbezinho pronto em `equipe/03-itaimbezinho` (`e5717c7`), 382 de 382 testes; HTML enviado. **Espera o OK do Lucas**; ainda sem avaliação do Supervisor. Custo no vértice: +15% de desenhos e +17% de triângulos; FPS não medido.
- 30/12, OK do Lucas para as seis recomendações do Topógrafo: Pico da Jararaca na coordenada (-29.068128, -49.984006) e na **altura real** (cerca de 68 m abaixo do Mirante), com cume e borda modelados; **250 m sem árvores** em volta do recebimento e o corredor dos cabos, mantendo a mata do fundo do vale; rio da fenda onde a drenagem do DEM indica, sem falha e com a mesma curva no mapa e no 3D; baixar WorldCover e Copernicus, confirmada a licença; Tigre Preto em -29.07152, -49.98893, com 195 m, a rever com o Copernicus. Branch `equipe/25-fortaleza`.
- 30/12: **piloto do Itaimbezinho APROVADO pelo Lucas.** Agora: acabamento dos pontos fracos (03), Supervisor e integração. Para seguir até a saída faltam duas decisões dele: posição da Véu da Noiva e como contar os 720 m.
- 30/12, OK do Lucas: **Véu da Noiva no km 1,8** (arroio Preá, lado oeste, cerca de 290 m de queda) e **720 m contados da crista mais alta até o rio perto da saída** (não só dentro dos paredões; rio sempre descendo). Próxima etapa do 03, depois do acabamento do piloto, Supervisor e integração: do km 0,8 até a saída.
- 30/12, **fila aprovada pelo Lucas** (uma etapa só começa com a anterior aprovada): 1) Itaimbezinho, acabamento do piloto; 2) Fortaleza, correções do Topógrafo; 3) Itaimbezinho até a saída; 4) Cachoeira do Tigre Preto; 5) **no fim: da serra ao litoral** (`docs/equipe/tarefas/serra-ao-litoral.md`, Topógrafo com 04 e 24), começando pela Fase 0, só diagnóstico. O anexo dessa tarefa não chegou.
- 30/12, Lucas: **antecipar só a Fase 0 da serra ao litoral e a correção do gerador de paredões**. Ordem: diagnóstico, OK dele, correção do gerador (depois das branches 03 e 25, que mexem nos mesmos arquivos). Encosta, planície, arroz e litoral seguem no fim da fila.
- 30/12, OK do Lucas: **corrigir o gerador de paredões** com as quatro recomendações: 1) as 85 paredes da moldura usam o DEM; 2) onde KML e DEM discordam vale o DEM, menos no piloto do Itaimbezinho, tirolesa e lançamento; 3) pontas do KML sem escarpa viram encosta; 4) baixar o relevo da planície só na vez dela, com licença conferida. Parede e terreno com o mesmo alcance; cor clara só na rocha. Um commit por etapa. Começa depois de integrar 25-fortaleza e 03-itaimbezinho.
- 30/12, pedido do Lucas: **complemento do arsenal do Pit** (flares fora dos 4 poderes, consequências, nível de procurado e polícia robótica): `docs/equipe/tarefas/arsenal-policia.md`. Entra depois dos 4 poderes; piloto só com os níveis 1 e 2, e OK dele para o resto. Onde houver conflito, vale esse texto.
- 30/12: 25 Fortaleza **integrado** (`equipe/25-fortaleza`): Pico da Jararaca, recebimento sem árvores, máscara de mata e campo, rios. Supervisor 8/8/7/9/8: reprovou só as pedras do Pico sem colisão, corrigidas pelo Gerente e conferidas no jogo; sem nova nota. 398 de 398 testes. Em aberto: turfeira clara, capão a leste do Pico, vídeo dos três pontos, FPS real.
- 30/12: 25 começou a **correção do gerador de paredões** em `equipe/25-paredoes`, sobre a junção do Fortaleza com `equipe/03-itaimbezinho` (este ainda com o Supervisor).
- 30/12, pedido do Lucas: **Missão 0, complemento** (KAELUM, nave Boitatá, luta alternada, golpe final): `docs/equipe/tarefas/missao-0-complemento.md` e `docs/historia.md`. Na fila; começa pelas fichas dos colegas, com OK dele.
- 30/12, Lucas: pedido consolidado recebido (arsenal do Pit, modo missão, 2071, Missão 0). **O texto não fica no repositório, que é público**; o Gerente passa a cada agente a parte dele. **Fila:** 1) relevo em andamento (Itaimbezinho, paredões, Itaimbezinho até a saída, Tigre Preto, serra ao litoral); 2) Parte A, arsenal, piloto submetralhadora; 3) Parte B, modo missão; 4) Parte C, 2071; 5) Parte D, Missão 0, cenas 1 e 2 primeiro. Piloto e OK do Lucas em cada parte. **Nada construído ainda.**
- 30/12, **OK do Lucas para a fila nova**: 1) arsenal só com recarga, sem mana e sem flecha; 2) hologramas e escudo antigos saem com os poderes antigos, e o Mach 3 passa para segurar Shift; 3) Pinhões viram **Bits**, mantendo o saldo salvo, e os valores são propostos na Parte B; 4) nada de marca real: o carro da história é "carro branco", e os nomes reais que restam no código saem; 5) na praça chegam reforços fora do contador, e derrotas dos colegas contam no total; 6) a quadra piloto do centro vem antes de 2071; 7) o Lucas torna o repositório privado antes da Parte B.
- 30/12: Supervisor **reprovou** o acabamento do Itaimbezinho (`a998f93`, 1ª vez): 8/6/6/9/7. Motivos: Pit entra na parede do fundo, rocha cobre parte da queda, água da cheia com borda reta, fundo 17% mais lento. Com o 03 para corrigir. Queda medida em 228,6 m: o Lucas decide se fica.
- 30/12: 25 gerador de paredões pronto em `equipe/25-paredoes` (`b0ad26e`): moldura 96 → 0 lados, paredes certas 20% → 88%, 414 testes. Com o Supervisor; prévia em HTML enviada ao Lucas. O Fortaleza não mudou: 33% das paredes dele batem com o DEM (decisão do Lucas).
- 30/12, OK do Lucas: **a queda das Andorinhas fica com 229 m**. Relevo do Fortaleza: sem resposta ainda; fica como está.
- 30/12: Supervisor **reprovou** os paredões (`b0ad26e`, 1ª vez): 7/6/9/8/8. Moldura corrigida e voo livre; faltam: furos na serra vistos de longe, parede começando 47 m abaixo da borda (mediana), lábio serrilhado. Com o 25 para corrigir. Fortaleza, número corrigido: 68% das paredes têm escarpa no DEM; 33% passam em todos os critérios.

## Padrão visual permanente (30/12/2026)
- Gravado em `docs/padrao-visual.md`, na skill `padrao-visual` e nos 25 agentes. Auditoria em `docs/equipe/auditoria-visual.md`. `CLAUDE.md` salvo com o OK do Lucas.
- Teste: o agente 05 recebeu uma tarefa sobre os postes da praça, sem citar o padrão. Abriu a skill como primeiro arquivo, respondeu as 5 linhas e consultou o documento e a auditoria.
- Itaimbezinho e paredões: correções retomadas depois da parada por limite de uso.

## Cartógrafo: mapa da região (31/12/2026)
- Agente 26 criado. Só pesquisa. Tarefa em `docs/equipe/tarefas/cartografo-regiao.md`. Fase 0 entregue (`docs/cartografia/fase-0.md`): relevo e satélite acessíveis; OSM, IBGE e MapBiomas dependem de liberar domínios. Piloto (setor 1) entregue em `docs/cartografia/s01-piloto-canions/`: 34 de 48 pontos certos, cobertura provisória; setor 2 espera o OK do Lucas.

## Patrimônio de Cambará (31/12/2026)
- Regra ATUAL/PRESERVAR registrada em `docs/equipe/tarefas/patrimonio-cambara.md`; entra na quadra piloto do centro (item 8 da fila) e na parte de 2071. Faltam o pedido principal, o `links.txt` e os prints.

## Dois botões de início (31/12/2026)
- Pedido do Lucas: **Jogar** abre o modo missão (Dia 1, que já existia) e **Escolher Personagem** abre a tela de sempre. A Missão 0 e as épocas continuam na Parte B/D da fila.
- Aberto: no Dia 1 o jogador é o Pit e o companheiro também é o Pit.

- 31/12, Itaimbezinho `49197d0`: **2ª reprovação** (7/8/8/9/7/8). Colisão, lâmina e água aprovadas. Falta custo (+13 a +15% em 2 de 8 direções), entalhe liso acima da queda e riscos no pé da parede.

- 31/12, decisão do Lucas: o rio do Itaimbezinho é o **Rio do Boi** (o IBGE diz "Rio Pavão").

- 31/12, decisão do Lucas: o Dia 1 continua com o **Pit**. Ideia nova: vestiário para criar o personagem (`docs/equipe/tarefas/criador-personagem.md`), aprovado para depois do modo missão (Parte B) e antes da quadra piloto do centro. Piloto primeiro.
