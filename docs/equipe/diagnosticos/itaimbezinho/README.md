# Itaimbezinho, Fase 0: diagnóstico (30/12/2026)

Só medição. Nada mudou no jogo. **Aguardando decisões e OK do dono.** Pedido completo: `docs/equipe/tarefas/itaimbezinho.md`.

| Fundura | Pedido | GLO-30 | SRTM | Jogo |
|---|---|---|---|---|
| Andorinhas (km 0,3) | 300 m | 0 | 15 | 8 |
| Cotovelo (km 2,3) | – | 275 | 6 | 288 |
| Máxima (km 4,6) | 720 m | 490 | 465 | 480 |

Extensão: 6,16 km até o afluente leste (pedido: 5,8). Depois do km 5,5 as bordas são incertas.

## Erros principais
1. Cabeceira rasa: o pé da parede é lido do DEM entupido (`terreno/bordas-itaimbezinho.js:34`).
2. Faltam Andorinhas e Véu da Noiva; o rio só nasce perto do km 1 (`tools/drenagem_itaimbezinho.py:58` e `:84`).
3. Fundo quase plano do km 1,8 ao 3,1.
4. Lado leste vira encosta de 51 a 53° após o km 2,5: a borda usada foge da quebra real. O KML completo do dono acompanha melhor.
5. Seção em caixa, sem negativos (`terreno/bordas-perfil.js:24`).

## Decisões do dono, em aberto
1. Qual arroio forma cada queda (ICMBio 2025: Preá forma a Véu da Noiva; outras fontes: Perdizes).
2. Onde fica a Véu da Noiva: km 0,9 ou km 1,8 (nenhuma fonte aberta traz a coordenada).
3. Como entender os 720 m.
4. 300 m nas Andorinhas contra o DEM. O rio precisa descer sempre: o trecho até perto do km 3,4 também seria rebaixado.
5. Trocar a borda pelo KML completo.
6. Trilhas em 1:1 e chegada do Viajar no Mirante do Vértice.

Posição das Andorinhas: DEM e notas do dono. CPRM e sites de viagem: lidos só por resumo de busca.
