# Quadro da equipe Canyon Fly

Estado: **Fase 0 entregue, aguardando OK do Lucas.** Ninguém editou o jogo. Branch de trabalho: `fix/estabilidade-e-planicie` (base `65fb06f`).

## Worktrees
- `isolation: worktree` nasce da branch padrão (`main`, `e2573c9`) e **não** contém o nosso trabalho. Provado em 29/12/2026.
- Método adotado: `git worktree add -b equipe/<agente>-<assunto> <pasta> fix/estabilidade-e-planicie`, seguido de `git merge-base --is-ancestor <base> HEAD`. Provado com duas worktrees.
- Worktree não leva alterações sem commit nem `node_modules`.

## Primeira leva
| # | Agente | Tarefa | Pastas | Estado |
|---|---|---|---|---|
| 1 | 22 caçador (depois 07 no vídeo) | Modo de teste, automação e gravação | `mundo/teste/`, `tools/jogar/`, `tools/video/` | aguarda OK |
| 2 | 03 terreno | Vértice do Fortaleza, etapa 4 e teste de todas as estradas | terreno, `t3d/test/eq-03-*` | aguarda OK |
| 3 | 08 rosto | Orelha, alargador, sobrancelhas e barba | `cabeca.mjs`, `rosto-pit.js` | aguarda OK e commit da base |
| 4 | 15, 16, 17 e 18, um por vez | Conceitos dos chefões e robôs, sem código | `docs/equipe/conceitos/` | aguarda OK |

## Em espera
- `centro/ruas` (`a7e444a`): ruas do centro, falta revisar e integrar.
- Fazendas, animais, NPCs da tirolesa, voo D, habilidades e controles.
