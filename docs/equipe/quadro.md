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
- 15 chefões: conceito entregue (`032bfd6`), em avaliação do Supervisor.
- 16 robôs pequenos: conceito em andamento. Depois: 17 e 18.
