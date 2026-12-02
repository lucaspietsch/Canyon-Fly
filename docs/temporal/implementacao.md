# Viagem temporal — Raia 1950

## Estado desta entrega

A otimização e o fluxo transacional foram implementados. A arte cinematográfica original e a validação em dispositivos reais continuam pendentes. Não afirmar que os travamentos no Safari/Android foram eliminados só com os testes de CPU.

A imagem foi enviada inline no chat; nenhum PNG/JPG correspondente foi disponibilizado no workspace. `portal/arte.js` contém `null` deliberadamente: não há URL quebrada nem outra ilustração substituindo a arte solicitada. Até receber o arquivo, a tela usa fundo escuro, RAIA 1950, VIAJANDO NO TEMPO... e progresso por etapas concluídas.

Após receber o original, salvar a versão otimizada em `icones/raia-1950.webp` e configurar `ARTE_VIAGEM_TEMPORAL`. A tela preserva a composição com `object-fit: contain`; o gerador de HTML inclui automaticamente arquivos `raia-1950.webp/png/jpg/jpeg`. O sistema PWA incorpora o arquivo no fingerprint de atualização. Também existem overrides `opts.imagemViagemTemporal` e `window.CANYONFLY_IMAGEM_TEMPORAL`.

## Causas encontradas

1. Os listeners `zonas.aoMudar` remontavam os lugares e a cidade em toda mudança de zona. O mesmo evento também notifica alterações reais de KML. Agora a reconstrução ocorre nas notificações sem zona anterior, preservando os objetos ao atravessar entre zonas.
2. Pista, vila e mudança de época disparavam regenerações completas repetidas de vegetação; o caminho reconstruía também turfeiras, passarelas e placas sem necessidade.
3. Cada cavalo recriava dezenas de geometrias idênticas, e os modelos, letreiros, construções e NPCs eram criados numa sequência síncrona.
4. O portal revelava a cena por timers, sem verificar recursos ou frames apresentados. O primeiro tick da Santana disparava outro clarão de 700 ms.
5. A renderização inicial podia ainda subir texturas/compilar variantes de shaders depois de o mundo aparecer.
6. O piso das samambaias percorria os polígonos densos inteiros, embora a distribuição de árvores já usasse uma janela de 450 m.

## Preparação e transição

- Fila cooperativa com orçamento de 3 ms por chamada, geradores pequenos, prioridade e cancelamento. O orçamento não preempta uma operação individual de GPU/JS; as medições registram o lote mais lento.
- Preparação de uma única Raia suspensa, sem ticks, hotspots, bloqueios ou colisores ativos no presente. As referências de UI/controles são dinâmicas, pois podem surgir depois do preload inicial.
- Pista, cercas, vila, pessoas instanciadas, gaúchos e letreiros têm preparação distribuída. Os construtores síncronos públicos continuam disponíveis para os outros sistemas.
- Cavalos e mulas compartilham geometrias imutáveis. Descartes de carroças/animais respeitam essa propriedade.
- Atualizações de vegetação são agrupadas. A troca de época refaz só a base, árvores, capim e samambaias. Árvores reutilizam geometrias/buffers e até duas distribuições; o cache adicional é limitado a 12 MiB. Piso denso usa a mesma janela de 450 m.
- A Raia é um lugar em cache, não um segundo mundo completo. Recursos do presente só são retidos se sua estimativa de buffers/texturas couber no orçamento por zona: 4 MiB conservadores quando a memória é desconhecida/baixa, 16 MiB quando `deviceMemory > 4`. A praça usa metade desse orçamento.
- Portal próximo prioriza a fila. Os sons oficiais 9/10 são preparados antecipadamente e reutilizam o motor de áudio e seu limite de cache.
- Durante a viagem, o loop continua renderizando, mas a simulação e os comandos ficam bloqueados. A preparação não usa duração fixa nem porcentagem baseada no relógio.
- Preparação inclui época/terreno, vegetação, colisões/piso, pose/câmera, atores, luzes, HUD/minimapa, áudio, texturas e shaders. Compilação em lotes usa as luzes reais; texturas são inicializadas separadamente. Em modo leve/touch, cada lote contém um objeto.
- A revelação exige três frames confirmados pelo loop real de renderização. Não basta aguardar três callbacks de `requestAnimationFrame`.
- Chegada do Pit a 55 m do solo, robótico, em postura aerodinâmica preparada, com rastros e impacto atmosférico do pool existente. A chegada usa uma cópia do próprio portal hexagonal verde/dourado; não copia a Rua Coberta moderna. O portal de retorno respeita altitude para evitar travessias a partir do chão.
- A missão `portal:passado` e o evento de época só são confirmados depois de preparar a chegada. Erros restauram a origem e liberam os controles. Poses/voo, câmera, atalhos, economia, missões e personagens permanecem nos sistemas existentes.

## Diagnóstico e medições

`M.portal.S.metricasAntes`, `metricas`, `metricasAposChegada` e `historicoMetricas` guardam dados locais do fluxo real. Os três segundos de observação depois da chegada não atrasam nem bloqueiam a jogabilidade. Registram FPS observado, pior frame, etapas, heap quando disponível, contadores do renderer e tarefas longas quando suportadas. Safari pode não expor heap/longtask; o relatório indica `null` ou ausência de suporte. Não há envio desses dados a terceiros.

Reprodução de CPU:

```sh
npm test --prefix t3d
node tools/medir-recursos-temporais.mjs
node tools/medir-viagem-temporal.mjs
npm run build --prefix t3d
```

Os JSON nesta pasta contêm os números efetivamente observados. São amostras de Node/Three, com Canvas sem rasterização; o benchmark da Raia usa rig de teste na fábrica de pessoas, mas modelos históricos, pista, cavalos e animações reais. Não medem GPU, FPS de navegador, rede nem memória total de um celular.

- Cena de recursos (floresta + 14 cavalos): 410 → 33 geometrias; 4.035.712 → 655.008 bytes de geometria (~84% menos). Criação de 14 cavalos: 90,9 → 7,6 ms na amostra comparativa; uma amostra intermediária registrou 23 ms. Não são garantias por aparelho.
- Três regenerações síncronas forçadas da floresta: 217,6 → 125,9 ms de CPU nessa amostra. O portal agora evita a sequência repetida e usa o gerador cooperativo.
- A criação inicial síncrona das árvores variou de 94,8 para 106,5 ms; não foi medida melhora nesse caminho. Na troca temporal, a distribuição nova levou 45,6 ms de CPU em 638 lotes, pior lote de 4,83 ms; recuperação do cache: 0,079 ms.
- Raia com 44 torcedores, 14 moradores e dois corredores: 461,4 ms de trabalho de CPU distribuídos em 1.873 lotes; pior lote observado de 10,03 ms. Não equivale ao tempo de espera real nem ao FPS de um celular.

## Testes realizados e limites

249 testes Node passaram, incluindo fila/prioridade/cancelamento, cache/registro idempotente, descarte compartilhado, pose aerodinâmica, primeira ida, retorno, nova ida, erro/retorno à origem, compilação em lotes e uma construção real da Raia com ticks de cavalos e gaúchos. Nos testes de orquestração, renderer/entrada são substitutos controlados: não são testes WebGL nem multitoque em aparelho.

O build passou. Persistem os dois avisos anteriores de chaves duplicadas `ceu` e `zq`.

Ainda é necessário verificar primeira ida, retorno e repetições no Safari do iPhone e Chrome/Android, observar as métricas reais, perda/restauração de contexto WebGL, entrada simultânea joystick/câmera/habilidades e memória após várias viagens.

A skill [Sites](skill://plugin_connector_1p_689987207de08191979cf68eca2941c6/sites/SKILL.md) determina: “If cua_repl.js is unavailable, skip browser QA: do not start a preview server, install a browser, or improvise another browser-control path.” A ferramenta não está disponível neste ambiente; por isso nenhum teste real em navegador/aparelho foi declarado como concluído.

## Arquivos principais

- `t3d/src/mundo/portal/{portal,viagem,trabalho,cache-raia,preparacao,memoria,tela-temporal,arte}.js`: preparação, cache, transação, tela e métricas.
- `t3d/src/mundo/lugares/{lugares,santana,hipica,santana-vila,publico-raia}.js`: carregamento, épocas, modelos e atores.
- `t3d/src/mundo/veg/{index,arvores,capim,samambaias}.js`: coalescência, cache e lotes de vegetação.
- `t3d/src/mundo/gente/pessoas.js` e `historico/gauchos.js`: preparação distribuída dos NPCs.
- `t3d/src/mundo/historico/{animais-compactos,caminhao-madeira}.js`: descarte seguro de geometrias compartilhadas.
- `t3d/src/mundo/poderes/{pit,pit-mobilidade,pit-postura,pit-voo,pit-rastros}.js`: bloqueio transitório, inicialização segura da chegada e efeitos existentes.
- `t3d/src/{andar,trolley3d}.js`, `mundo/index.js`, `mundo/cidade/cidade.js`: entrada, loop de renderização e preservação de recursos entre zonas.
- `t3d/test/viagem-temporal.test.mjs`, `test/helpers/raia.mjs`, `tools/medir-*.mjs`: verificação e medições reproduzíveis.
- `tools/gerar-html-jogavel.cjs`: incorporação da arte original no HTML quando seu arquivo estiver disponível.
