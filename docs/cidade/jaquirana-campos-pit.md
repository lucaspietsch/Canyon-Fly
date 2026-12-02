# Jaquirana, campos e subida acelerada de Pit

## Jaquirana–RS

O `export(3).kml` municipal original está preservado em `referencias/jaquirana-export.kml` (705 linhas, incluindo estradas rurais). A primeira integração usa a sede urbana: **78 trechos, 34 nomes e 1.183 vértices**. O recorte conserva os vértices das ruas e inclui Avenida Central, Rua da Pátria e Rua São José. A envoltória residencial é um recorte de trabalho, não um limite municipal oficial. Os trechos rurais permanecem no original para próximas etapas.

A região `jaquirana-rs` tem leitura de KML separada das cidades SC, elevação regional SRTM em grade de 30 m (~40 KiB) e chegada projetada sobre uma rua. A geometria só é construída por proximidade; sair da cidade libera os recursos. Acesso: Menu → Viajar → Jaquirana–RS. Os prédios específicos dependem de referências futuras.

Regenerar: `python docs/cidade/importa_jaquirana.py`. O KML canônico fica em `data/kml/jaquirana.kml`.

## Superfície contínua fora das áreas já construídas

Áreas sem malha recebem campos com coxilhas suaves e manchas procedurais de mata, banhado e turfeira. A cobertura é uma base visual/procedural, não um inventário oficial dos habitats. Quando há DEM regional, as alturas utilizam seus dados com suavização; o relevo existente orienta as transições. Fora da cobertura altimétrica, prolongam-se suavemente as cotas das bordas dos recortes vizinhos, com ondulações pequenas, evitando saltos artificiais para zero.

Estradas, terreno urbano, áreas manuais do Fortaleza e células dos paredões ao Itaimbezinho preservam suas superfícies específicas. Perto das áreas existentes, a nova superfície se funde gradualmente ao terreno anterior. As áreas externas tornam-se caminháveis, mantendo as proteções existentes no parque e nos cânions.

O terreno próximo usa células de 384 m, com triângulos a cada 24 m. O apoio dos pés interpola **os mesmos triângulos que aparecem na tela**. Plantas compartilham modelos e materiais por instâncias; os trechos distantes usam uma única malha simples, preparada em pequenas fatias. Vegetação detalhada e superfícies próximas são descartadas ao se afastar. Araucárias ficam restritas a terrenos altos e pouco inclinados; áreas úmidas recebem juncos.

## Subida de Pit

- W/Subir sem direcional horizontal: 22 m/s normalmente, 66 m/s com E/Turbo 3×; Espaço/Hipersônico usa o limite existente de 4.000 km/h.
- Ao combinar a subida com direcional para a frente, a subida conserva 22 m/s; o acelerador horizontal mantém seu funcionamento anterior.
- Espaço sozinho continua acelerando para a frente. Espaço + Subir, sem direcional horizontal, acelera a subida sem iniciar avanço automático.
- Descida, limites de altura, pouso, colisão, inércia, subida automática e atalhos são preservados. Soltar o acelerador devolve a velocidade vertical normal.

Os mesmos eventos atendem teclado e botões mobile. Testes verificam velocidades, exceção de avanço horizontal, geometria/apoio, biomas, dados de Jaquirana, viagem e descarregamento.
