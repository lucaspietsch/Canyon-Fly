# Cartógrafo: mapa da região (pedido do Lucas, 31/12/2026, texto original)

Crie o subagente "cartografo" em .claude/agents/ e entregue a ele esta tarefa.
Ele SÓ pesquisa e mapeia: não edita o jogo, o terreno nem arquivos de outros agentes.

## OBJETIVO
Mapear, vista de cima, a região que o jogo vai usar no futuro. O resultado será levado para outra conversa, onde vira o prompt final em PDF.

## ÁREA (polígono fechado, com Cambará do Sul dentro)
Porto Alegre > litoral norte do RS (Tramandaí, Torres) > litoral sul de SC (Laguna) > Garopaba > Urubici > São Joaquim > Caxias do Sul > Porto Alegre.
Inclua 10 km de margem e a faixa de mar junto à costa.
Deixe a estrutura pronta para expandir depois.

## FASE 0 (só análise, espere meu OK)
1. Teste o acesso a cada fonte. Se a rede bloquear alguma, liste os domínios que preciso liberar. Não troque dado bloqueado por suposição.
2. Informe licença, ano, resolução e tamanho do download de cada fonte.
3. Mostre o polígono num mapa e proponha a divisão em setores.

## FONTES
- OpenStreetMap: cidades, estradas, rios, lagoas. Use extrato regional pronto, sem sobrecarregar os servidores públicos.
- IBGE: limites e nomes dos municípios.
- MapBiomas, coleção mais recente: uso e cobertura do solo.
- Copernicus DEM ou o DEM que o jogo já usa: relevo.
- Sentinel-2 com pouca nuvem: cores, talhões e conferência.

Não extraia imagens nem dados do Google Maps, Earth ou Street View.

## CAMADAS
1. Cidades: mancha urbana, nome, bairros nas maiores e densidade.
2. Estradas principais, pontes e ferrovias.
3. Rios: nome, percurso, largura aproximada e foz.
4. Lagos, lagoas, represas e banhados.
5. Floresta: ombrófila mista, ombrófila densa, mata de galeria e restinga.
6. Campo: campos de altitude, turfeiras, vassourais e pastagem.
7. Plantações: por cultura quando a fonte permitir (arroz, soja, milho, maçã, uva, banana), com tamanho, formato e direção dos talhões.
8. Silvicultura: separada da mata nativa. Pinus, eucalipto ou acácia só quando houver evidência.
9. Relevo: altitude, borda da serra, cânions, escarpa, vales e planície.
10. Litoral: praia, dunas, costões, barras e mar.

## REGRAS
- Guarde tudo em coordenadas reais, sem comprimir. Proponha à parte como caber no jogo, mantendo a altitude 1:1 e reduzindo só as distâncias.
- O DEM decide a altitude. MapBiomas e satélite decidem a cobertura.
- Quando duas fontes discordarem, mostre as duas e marque CONFIRMAR.
- Nada inventado: todo dado tem fonte e ano.

## ORDEM
1. Piloto: Cambará do Sul, cânions, Praia Grande, Jacinto Machado e Torres. PARE e me mostre antes de seguir.
2. Litoral até Garopaba.
3. Garopaba, Urubici e São Joaquim.
4. São Joaquim, Vacaria e Caxias do Sul.
5. Caxias do Sul, Porto Alegre e litoral norte do RS.

## ENTREGA (um .zip leve por setor, para eu baixar e anexar)
- RELATORIO.md: coordenadas, o que há em cada área, cores dominantes por estação, forma dos talhões, transições entre ambientes, fontes e lista CONFIRMAR.
- Mapas PNG com legenda, escala e norte: um geral, um de cobertura, um de relevo e um de água.
- GeoJSON simplificado por camada.
- CREDITOS.md com fontes e licenças.

Deixe os dados brutos fora do Git e nada na main sem meu OK.

## CONFERÊNCIA
Antes de entregar cada setor, compare pelo menos 20 pontos espalhados com o Sentinel-2 e informe quantos bateram e quais erraram.
