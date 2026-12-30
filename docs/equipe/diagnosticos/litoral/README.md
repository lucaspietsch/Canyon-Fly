# Da serra ao litoral, Fase 0: paredões falsos (30/12/2026)

Só medição; nada mudou no jogo. **Aguardando OK do dono.** Pedido: `docs/equipe/tarefas/serra-ao-litoral.md`. Lista completa: `paredes-suspeitas.csv`.

- **Causa principal (F):** 85 paredes retas de 450 m (38 km) no lado leste e sul das células de borda, topo fixo em 1.032,4 m. Em `terreno/bordas-itaimbezinho.js`, `monta()` e `naCelula()`: o vértice na divisa cai numa célula que não existe e recebe a altura do planalto. Trocando pelo DEM, em memória: 85 → 0.
- **Paredes da borda** (258 trechos): 24% certas; 37% (D) com a quebra do DEM a mais de 90 m da linha; 26% (A) sem escarpa no DEM; 8% (B) com topo acima do terreno; 2% (C) sem planalto atrás; 2% (E) com o lado invertido. Origem: `prepara()` usa o topo máximo até 140 m atrás e a base mínima até 350 m à frente.
- **LOD:** parede desenhada até 3.400 m, terreno só até 2.200 m (baixa) ou 3.100 m.
- **Pontas brancas:** cor da rocha escorre pelos triângulos do lábio até o campo (`monta()`, `rock`). **Cara de madeira:** shader de rocha por inclinação no terreno (`visual/terreno-cinema.js:59-85`), sem linha isolada.
- **Mar** entre 111 e 308 m nos perfis, em vez de 0. O DEM contínuo acaba entre 8 e 19 km; depois o jogo inventa morros de até 446 m.

Proposta: 1) vértice sem dono usa o DEM; 2) linha na quebra do DEM, topo e base só na faixa da escarpa; 3) parede e terreno com o mesmo alcance e LOD, cor clara só na rocha. Protegidos: piloto do Itaimbezinho, tirolesa, lançamento.
