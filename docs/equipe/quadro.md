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

## Pendências conhecidas
- Rosto do Pit salvo só como base, **não aprovado**. Teste de triângulos falha: 82.525 para o máximo de 60.000 (agente 08 reduz).

## Decisões do Lucas
- 29/12/2026: **Lobisomem é o chefão piloto.** Construção só depois da primeira leva (nesta leva, a Equipe D entrega apenas conceitos).

## Andamento
- 15 chefões: conceito `032bfd6` **reprovado (1 de 3)**, notas 7/7/7/7. 2ª versão `af39e1c` em reavaliação. Itens cobrados:
  1. Gritador: mão em concha junto à boca e brilho na garganta.
  2. Lobisomem, fase 3: criar janela do ponto fraco, definir como vencer a perseguição e tratar o fim no 7º marco (`chefoes.js:118`).
  3. Um só código de formas de aviso, igual no texto e na folha, com todos os ataques.
  4. Devolver dupla, névoa, galhada, moradores falsos e espinhos, ou listar como cortes para o Lucas decidir.
  5. Desenhar as outras 5 formas do Anhangá e uma pose de aviso por chefão.
  6. Citar a fonte de "1,1 km" e acertar a escala das araucárias.
- 16 robôs pequenos: conceito `50559a5` **reprovado (1 de 3)**, notas 7/7/8/7. Em correção:
  1. Arquivo único de dificuldade (níveis, vida, dano, reação, quantidade), combinado com o 18.
  2. Duração alvo por robô, vida própria do nó-mestre e limite de peças por salva.
  3. Luz dos carrapichos sem triângulo (forma reservada ao ponto fraco); ícone do cerco com saída aberta.
  4. Cabo da aranha perto da borda; limites e peças do rastreador coerentes.
  5. Desenhar o desgaste; afastar o rastreador de obras conhecidas.
  6. Teto de chamadas de desenho e regra de sombras; seis patas é decisão do Lucas.
- Na fila: 17 e 18.
- 22 modo de teste: 1º commit (`9606a23`); roteiros e gravador em andamento.

## Defeitos confirmados nas lutas (simulação, falta reproduzir no jogo)
- Investida e salto não ferem quem está no caminho (Lobisomem; mesma falha de investida no Gritador e no Anhangá).
- Lobisomem, fase 3: a luta termina em "fugiu", tanto ao segui-lo quanto no 7º marco dentro da arena.
- Seis mísseis no mesmo quadro contam como um acerto. O bote do Boitatá não avança.
- A confirmar: em "O lobo voltou", a janela da luta (0h a 1h) pode acabar antes de o jogador chegar à Olaria.
