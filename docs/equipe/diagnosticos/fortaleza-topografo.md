# Cânion Fortaleza e Cachoeira do Tigre Preto, Fase 0 (30/12/2026)

Só medição; nada mudou no jogo. **Aguardando decisões do dono.** Pedidos: `docs/equipe/tarefas/topografo-fortaleza.md` e `cachoeira-tigre-preto.md`.

- **Pico da Jararaca** (-29.068128, -49.984006) = jogo x -5584, z -1729, no campo, a 33 m da borda. **Seta do dono** (lida no print) = -29.067433, -49.988198, dentro do vão. Distância: 415 m.
- **Altitude** (maior em 60 m): Mirante 1107 m no SRTM e 1104 no jogo; Pico 1039 e 1038. Diferença de 68 m no DEM, contra 10 m pedidos.
- **Alinhamento** jogo x satélite: vértice 156 m, ponta da fenda lateral 115 m, Mirante 53 m, borda 42 m (mediana). Precisão da leitura: 8 m por pixel. Pedra do Segredo não existe no jogo.
- **Recebimento:** 0 árvores em 60 m, 12 em 150 m, 226 em 250 m. Corredor dos cabos com 60 m de folga: 48 no campo (`veg/capoes-borda.js:4`) e 89 copas no vale (`cenario.js:362`). Filtro atual: `veg/arvores.js:99`. Outros erros: discos cinza raiados (`cenario.js:333`), manchas salmão a oeste, capim que acaba em círculo, árvores enfileiradas na borda.
- **Rios:** o cruzamento da fenda lateral coincide com a drenagem do DEM (30 m). Falha de 34 m no encontro só no mapa (`minimapa.js:59`; o 3D liga em `cenario.js:257`). Mapa em retas, 3D em curva.
- **Mata:** 110 de 194 manchas do jogo caem em campo no satélite (aproximado). Fonte sugerida: ESA WorldCover 2021, 10 m, conferida com Sentinel-2; confirmar a licença antes de usar.
- **Tigre Preto:** queda em -29.07152, -49.98893, a 41 m do ponto da foto; jogo e drenagem coincidem. Altura no SRTM: ~195 m (±30, inclui encosta); jogo: 139 m. Publicado, só por resumo de busca: ~250 m. Desenho em `cenario.js:160` e `306-319`.

Decisões em aberto: Pico pela coordenada ou pela seta; altura do Pico; raio sem árvores; rio pela drenagem; baixar WorldCover (60 MB) e Copernicus (9,6 MB); posição e altura da cachoeira.
