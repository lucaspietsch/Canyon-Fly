# Áreas e pontos reais de Cambará do Sul

Fontes: KMLs e capturas de Google Earth fornecidos pelo Lucas em dezembro de 2026. Coordenadas dos polígonos são mantidas integralmente; as posições das câmeras de rua orientam os marcos que ainda não têm polígonos próprios. Dimensões e detalhes das fachadas são aproximações visuais.

- **Campo de futebol:** polígono do KML (3), com aproximadamente 119 × 77 m; marcações, traves com redes e arquibancada. Superfície acompanha o relevo. A identificação `a` no arquivo original é tratada como campo pela localização, sem importar o cemitério duas vezes.
- **Cemitério:** polígono côncavo do KML (2); recorte preservado, pátio de acesso adicional, cobertura da entrada, caminhos e 286 jazigos/lápides no perfil leve. Construções coloridas e cruzes sem nomes reais.
- **SCAB:** castelinho vermelho e cinza, placas, viatura leve, caminhão de bombeiros, equipe com uniforme cinza e conversas. Pátio e estacionamento são encaixados fora das ruas e calçadas.
- **Parquinho:** três torres com ponte, escorregadores, balanço, bancos e cerca; crianças e acompanhantes, sem criar mecânicas de combate ou habilidades.
- **Casa do Turista:** modelo substitui o antigo bloco do catálogo, com fachada clara, janelas verdes, identificação e guia interagível.
- **Rótula:** ilha baixa, meio-fio claro, gramado e poste ornamental. O tráfego desvia da ilha.

Reservas impedem casas geradas dentro do campo, cemitério, pátio e complexo da SCAB. Vegetação procedural respeita essas áreas. Modelos estáticos são compactados por cor; NPCs usam instâncias e os locais são carregados e descartados por proximidade. Não há novas luzes dinâmicas.

Verificação: `node t3d/test/browser/pontos-reais-game.cjs` valida geometria, limites, duas viaturas, NPCs, ausência de casas sobre as reservas e limpeza de hotspots/colisores ao descarregar.
