# Cartografia, Fase 0: acesso, fontes e setores

Testes feitos em 31/12/2026, do ambiente do projeto. Nada do jogo foi alterado. **Fase aprovada pelo Lucas em 31/12/2026**, com Vacaria como vértice e o piloto liberado: [setor 1](s01-piloto-canions/RELATORIO.md). As tabelas de acesso abaixo são do primeiro teste.

![Área e setores](fase-0-setores.png)

## 1. Acesso
| Fonte | Endereço testado | Resultado |
|---|---|---|
| Copernicus DEM GLO-30 | copernicus-dem-30m.s3.amazonaws.com | **Funciona** (200); recorte por Range testado (206) |
| Sentinel-2 L2A | sentinel-cogs.s3.us-west-2.amazonaws.com | **Funciona** (200); listagem, metadados e recorte por Range testados |
| Catálogo STAC do Sentinel-2 | earth-search.aws.element84.com | Bloqueado pela rede; não faz falta, cada cena tem seu JSON no bucket |
| MapBiomas, site e legendas | brasil.mapbiomas.org | **Funciona** (200) |
| MapBiomas, mapas | storage.googleapis.com/mapbiomas-public | **Recusa do próprio Google** (403, `AccessDenied`): sem listagem; caminhos tentados das coleções 9, 10, 10.1, 11 e 12 também dão 403. Esses caminhos seguem o padrão antigo; o 403 não distingue "não existe" de "proibido" |
| MapBiomas, download oficial atual | drive.google.com (é para onde o site manda) | Bloqueado pela rede |
| OSM, extrato Sul | download.geofabrik.de, download.openstreetmap.fr | Bloqueados pela rede |
| OSM, planeta inteiro | osm-pds.s3.amazonaws.com | Responde, mas o arquivo tem 96,6 GB (24/12/2026): inviável |
| IBGE | geoftp, servicodados, geoservicos, bdiaweb, apisidra, sidra, portaldemapas e www (.ibge.gov.br) | Todos bloqueados pela rede |

### Depois da liberação (mesmo dia)
| Domínio | Resultado |
|---|---|
| `geoftp.ibge.gov.br` e `servicodados.ibge.gov.br` | **Funcionam** |
| `apisidra.ibge.gov.br` | A API de valores **funciona**; a raiz dá 403 |
| `drive.google.com` | A pasta da Coleção 11 abre, mas o arquivo responde "cota excedida" |
| `download.geofabrik.de` | Liberado, mas a conexão cai no TLS em todas as tentativas |

### Domínios pedidos na Fase 0
| Domínio | Para quê | Sem ele falta |
|---|---|---|
| `download.geofabrik.de` | extrato OSM Sul | cidades, bairros, estradas, pontes, ferrovias, nomes de rios e lagoas |
| `geoftp.ibge.gov.br` | malha municipal; vegetação do IBGE | limites oficiais; tipos de floresta e campo |
| `servicodados.ibge.gov.br` | nomes e códigos dos municípios | conferência de nomes e sedes |
| `drive.google.com` e `drive.usercontent.google.com` | MapBiomas Coleção 11 (o segundo costuma servir o arquivo; não testado) | cobertura oficial: silvicultura, arroz, soja, restinga, campo |
| `apisidra.ibge.gov.br` (opcional) | produção agrícola por município | milho, maçã, uva e banana por município |

Para o MapBiomas há outra saída: o Lucas baixa o arquivo do Drive e anexa.

## 2. Fontes
| Fonte | Licença (onde foi lida) | Ano | Resolução | Área toda | Piloto |
|---|---|---|---|---|---|
| Copernicus GLO-30 | Uso livre, com atribuição e aviso obrigatórios (`INFO/eula_F.pdf` dentro da célula S30 W050) | dados 2010-2014 | 1″, cerca de 30 m | 13 células, 453 MB | 4 células, 140 MB |
| Sentinel-2 L2A | Uso livre com aviso da fonte (lida depois da Fase 0; ver CREDITOS do setor 1) | 2026 | 10 m (B02, B03, B04, B08); 20 m (B05-B07, B8A, B11, B12, SCL) | 10 quadros | 4 quadros |
| MapBiomas 30 m, Coleção 11 (12/08/2026) | CC BY 4.0 (rodapé de brasil.mapbiomas.org) | série de 41 anos | 30 m | tamanho não verificado | idem |
| MapBiomas 10 m, Coleção 4 (legenda de 21/08/2026) | CC BY 4.0 (idem) | não verificado | 10 m | não verificado | idem |
| OSM Sul (Geofabrik) | **Não confirmada** aqui (openstreetmap.org bloqueado) | contínuo | vetor | não verificado | recorte do mesmo arquivo |
| IBGE | **Não confirmada** | não verificado | vetor | não verificado | idem |
| DEM do jogo | SRTM em domínio público; Copernicus como acima (`CREDITOS.md`) | ver origem | 30 m (Fortaleza a Itaimbezinho: 60 m) | cobre só Cambará, cânions, Jaquirana e centros de Praia Grande e Jacinto Machado | parcial |

### Células do GLO-30 (MB)
| | W052 | W051 | W050 | W049 |
|---|---:|---:|---:|---:|
| S28 (28° a 27° S) | 43,2 | 42,8 | 45,3 | 22,7 |
| S29 | 43,3 | 42,4 | 43,4 | 9,1 |
| S30 | 49,0 | 44,4 | 9,6 | só mar |
| S31 | 36,4 | 21,9 | só mar | só mar |

**Relevo:** usar só o GLO-30 em toda a área, para não misturar com o SRTM do jogo. O DEM do jogo serve de comparação.

### Sentinel-2
- Quadros: 22J **EN, FN, EP, FP** (piloto), DM, EM, DN, GP, FQ, GQ; mais DP, por causa de Vacaria. DM e GP precisam de cenas de duas órbitas, porque uma só deixa faixas sem imagem perto de Porto Alegre e de Laguna.
- Tamanho por cena (exemplo FP, 09/07/2026): B02 201 MB, B03 214, B04 212, B08 240, bandas de 20 m 56 a 60 cada, SCL 2,5, cor natural (TCI) 306.
- Range testado: a visão geral de um quadro custou menos de 1 MB; um recorte de 10 × 10 km a 10 m em cor natural custou 8 MB.
- Cenas do piloto com pouca nuvem em EN e FN no mesmo dia: 29/03, 28/04, 07/07, 01/08 e 25/09/2026 (até 2,3 %). Verão: FN 12/02 (1,7 %) e EN 28/01 (8,1 %). De outubro a dezembro nenhuma cena de EN ficou abaixo de 9 %. Conferi com os olhos só 01/08.
- Armadilha: uma cena quase vazia aparece com 0 % de nuvem (ex.: FN 07/09/2026, 2 % do quadro). `s2_catalogo.py` descarta essas.

### Alternativas acessíveis (dependem do OK)
- **ESA WorldCover 2021, 10 m**, já usado no jogo (CC BY 4.0 segundo `CREDITOS.md`): 4 blocos, 258 MB. Não separa silvicultura de mata nem uma lavoura de outra.
- **Overture Maps 2026-12-16.0** (estradas, água, limites, lugares; em boa parte derivado do OSM): o bucket responde. Só o tema de estradas tem 73 GB no mundo; o recorte por Range não foi testado, exige pacote novo e a licença não foi confirmada.

## 3. Área e setores
Vértices (lat, lon), na ordem pedida, com Vacaria incluída depois: Porto Alegre −30,0318, −51,2065; Tramandaí −29,9841, −50,1322; Torres −29,3334, −49,7333; Laguna −28,4843, −48,7772; Garopaba −28,0275, −48,6192; Urubici −28,0157, −49,5925; São Joaquim −28,2887, −49,9457; Vacaria −28,5079, −50,9418; Caxias do Sul −29,1629, −51,1792.
Fonte de todos: `municipios.csv` de github.com/kelvins/municipios-brasileiros (MIT), cópia de terceiro com códigos do IBGE. Comparados com as sedes do IBGE (Localidades 2022), diferem de 0,01 km (Urubici) a 2,2 km (Porto Alegre). Não mudei os vértices: a margem de 10 km cobre a diferença.

Polígono: 32.580 km². Com margem de 10 km e 10 km de mar a partir da costa: **41.310 km²** (37.750 de terra e lagoas, 3.560 de mar). Cambará do Sul fica dentro.

| Ordem | Setor | km² | Terra | Mar |
|---|---|---:|---:|---:|
| 1 | Piloto: Cambará, cânions, Praia Grande, Jacinto Machado, Torres | 7.510 | 6.280 | 1.240 |
| 2 | Litoral até Garopaba | 6.180 | 4.760 | 1.420 |
| 3 | Urubici e São Joaquim | 6.650 | 6.650 | 0 |
| 4 | São Joaquim, Vacaria e Caxias | 9.220 | 9.220 | 0 |
| 5 | Caxias, Porto Alegre e litoral norte RS | 11.740 | 10.840 | 900 |

**Vacaria** entrou como vértice entre São Joaquim e Caxias; antes ficava fora mesmo com a margem.
Garopaba fica no setor 2, São Joaquim no 3 e Caxias no 4, para nenhuma cidade ser mapeada duas vezes. Áreas medidas em grade de 200 m.

## 4. Estrutura proposta
```
/home/user/cartografia-dados/          fora do Git
  bruto/<fonte>/<ano-ou-versao>/       arquivos como vieram
  recortes/<setor>/<fonte>_<ano>.*     só o pedaço do setor
  entregas/<setor>_v1.zip
docs/cartografia/<setor>/              RELATORIO.md, CREDITOS.md, mapas PNG
tools/cartografia/setores.json         limites; um setor novo é um item novo
```
Setores: `s01-piloto-canions`, `s02-litoral-sc`, `s03-serra-sc`, `s04-campos-vacaria`, `s05-poa-litoral-rs`; os próximos seguem de `s06-`. Camadas: `<setor>_<nn-camada>.geojson`, em lat/lon WGS84, cada feição com `fonte`, `ano` e `confirmar`.

**Disco (estimativa):** baixar as 4 bandas de 10 m inteiras, em 4 estações, daria cerca de 14 GB no piloto e 35 GB no total. Proposta: 20 m para a área toda e 10 m só em recortes. Assim, até 2 GB no piloto e 6 GB no total, mais OSM, IBGE e MapBiomas (tamanhos não verificados).

**Pacotes Python** (instalados depois do OK, fora do Git; pyarrow não):
| Pacote | Por quê |
|---|---|
| rasterio | recortar e reprojetar MapBiomas, DEM e Sentinel-2 (este em UTM) |
| shapely, pyproj | cortar, simplificar e medir polígonos com precisão |
| pyogrio | ler os arquivos do IBGE e o extrato OSM |
| scipy | separar talhões e medir forma e direção |
| pyarrow | só se a Overture for aprovada |

`cog.py` já lê recortes do DEM e do Sentinel-2 só com numpy; os pacotes são para o resto.

## 5. O que não dá para mapear
- **Maçã, uva, banana e milho por talhão.** Na legenda da Coleção 11, na região, só arroz, soja, cana, citros e café têm classe própria; o resto cai em "outras lavouras". O IBGE daria só o total por município.
- **Pinus, eucalipto e acácia.** O MapBiomas junta tudo em Silvicultura. A espécie ficará como CONFIRMAR, salvo evidência.
- **Ombrófila mista ou densa.** O MapBiomas junta as duas em Formação Florestal. O mapa de vegetação do IBGE deve separá-las, em escala mais grossa (bloqueado; conteúdo não verificado). A mata de galeria só sai como dedução: floresta junto a rio.
- **Turfeira, vassoural e campo de altitude.** Sem classe própria no MapBiomas. Altitude e satélite dão indícios, não prova.
- **Estradas, bairros, pontes e nomes de rios**, enquanto OSM e IBGE estiverem bloqueados.
- **Rios estreitos:** a 10 m, largura abaixo de uns 20 m não é confiável.
- **Paredes de cânion:** a célula de 30 m suaviza a borda vertical, como já visto em `docs/topografia/fortaleza.md`. O GLO-30 mede a superfície, então inclui copas e prédios.
- **Fundo do mar e barras:** nenhuma fonte da lista traz profundidade, e barras mudam entre datas.
- **Conferência:** se o Sentinel-2 criar uma camada, não pode ser a única prova dela; os 20 pontos vão usar outra data ou fonte.

## 6. Refazer
`python3 tools/cartografia/mapa_fase0.py PASTA_DE_DADOS SAIDA.png` (baixa cerca de 9 MB na primeira vez) e `python3 tools/cartografia/s2_catalogo.py 2026 22JEN,22JFN 1,4,7,10`.
A máscara de água do DEM trata o Guaíba e a Lagoa dos Patos como oceano; o script os conta como água interior.
