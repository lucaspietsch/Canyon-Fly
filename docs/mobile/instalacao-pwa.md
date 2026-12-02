# CanyonFly — instalar na tela inicial

Atualização de 2 de dezembro de 2026. A instalação usa a versão HTTPS do jogo. O site continua com acesso privado do proprietário; esta mudança não altera o compartilhamento.

## No Android

Abra o link do CanyonFly no Chrome (ou outro navegador com instalação de apps web). Na abertura, acesse **Configurações → App na tela inicial**. Durante a partida, use **Menu → Configurações → App na tela inicial**. Quando o navegador oferecer instalação, o botão **Instalar CanyonFly** abre a confirmação nativa. Se ainda não houver convite, a ajuda mostra como usar **Instalar aplicativo / Adicionar à tela inicial** no menu do navegador. A disponibilidade e o nome exato da opção dependem do navegador e de seus critérios de instalação.

Depois abra pelo ícone CanyonFly. O manifesto pede **standalone** e **landscape**, com fundo/tema `#0b0e08`. A orientação também é solicitada após um toque quando o modo app e a API permitem; isso não modifica controles ou física.

## No iPhone ou iPad

Abra a versão online no **Safari**, toque em **Compartilhar → Adicionar à Tela de Início** e confirme **Adicionar**. Se aparecer **Abrir como App**, mantenha ativado. Abra pelo novo ícone. Os metadados Apple habilitam modo app e título CanyonFly; os PNGs Apple incluem 120, 152, 167 e 180 px, com fundo opaco.

O iOS decide a disponibilidade da opção de instalação e pode ignorar o bloqueio de orientação do manifesto. Gire o aparelho para jogar na horizontal. O modo instalado retira a barra de endereço, mas a interface do sistema operacional continua sob controle do iOS.

O HTML único baixado continua jogável. Arquivos `file:`, `blob:` e versões embutidas não registram service worker nem simulam uma instalação PWA. Nesses casos, a ajuda oferece o link HTTPS instalável. Instalar exige acesso ao site privado e pode exigir login na conta autorizada.

## Logo e ícones

O ícone anterior era um CF genérico em um círculo. Foi criada uma versão quadrada otimizada da identidade CanyonFly: C em prata, F em laranja/dourado, cânion, arco de voo e detalhe ciano. O nome CanyonFly permanece como assinatura. A arte-base está em `icones/pwa/canyonfly-app-master.png`; o layout e a marca da abertura do jogo foram preservados.

Foram exportados PNGs opacos em **16, 32, 48, 96, 120, 152, 167, 180, 192, 256 e 512 px**, além de **192 e 512 px maskable** em arquivos próprios. O manifesto distingue `purpose: any` de `purpose: maskable`. A arte essencial cabe no círculo seguro com diâmetro de 80% do lado; uma verificação dos pixels claros fora dessa região retornou zero. O fundo ocupa todo o quadrado, sem cantos arredondados desenhados, para que o sistema aplique sua máscara.

O favicon ICO contém 16/32/48/64 px. Também há favicons PNG 16/32 e referências Apple com tamanho explícito. O build usa hashes nos caminhos do manifesto, favicon e ícones para evitar reutilizar a versão antiga pelo cache HTTP. O sistema operacional pode manter sua própria cópia do ícone por algum tempo; o jogo não força a remoção de apps ou dados.

Para recriar os tamanhos a partir da mesma arte: `bash tools/gerar-icones-pwa.sh` (ImageMagick). Esse script faz apenas os derivados técnicos de escala e formato; não cria outra marca.

## Manifesto, instalação e atualizações

`manifest.webmanifest` define id e scope relativos `./`, nome/short_name CanyonFly, start_url `./?origem=app`, idioma pt-BR, standalone, landscape, cores e ícones reais. Os caminhos relativos funcionam tanto na raiz do site quanto em `/Canyon-Fly/` no GitHub Pages. O id estável evita criar outra identidade a cada versão.

`jogo/pwa.js` registra `sw.js` na raiz desse mesmo escopo, depois do carregamento inicial da página, com `updateViaCache: none`. A partida não aguarda a instalação ou o cache. O convite `beforeinstallprompt` só é apresentado após ação do jogador; cancelar não instala, e `appinstalled` não recarrega a partida. O botão continua oferecendo instruções quando o navegador não fornece convite nativo. Apenas entrar em tela cheia no navegador não é tratado como instalação.

Uma atualização pode ficar aguardando até fechar as instâncias antigas do app. Quando detectada, aparece **Atualizar e reiniciar o jogo** nas configurações/ajuda. O worker só executa skipWaiting por essa ação explícita; a partida não reinicia no meio do voo por uma atualização em segundo plano.

## Cache e saves

O shell pequeno é preparado com menu, página offline, logo/ícones, imagem de abertura e scripts leves. **O mundo 3D e a biblioteca de áudio não são pré-baixados ao instalar.** Recursos do jogo passam a ser armazenados conforme forem solicitados por páginas controladas pelo worker. Ter aberto um arquivo antes de o worker ficar ativo não garante sua cópia no cache offline.

O cache de recursos é limitado a **32 MiB**, **64 entradas**, **8 MiB por arquivo**; gravações e falhas de quota não bloqueiam a resposta ao jogo. Recursos versionados usam a cópia em cache; dados mutáveis consultam a rede e usam a cópia como fallback quando necessário. A navegação consulta a rede primeiro, com prazo de 4,5 s; o shell tem prazo de 8 s por recurso. O mundo completo offline não é prometido: faltando um recurso ainda não guardado, pode ser necessária conexão.

O worker não intercepta POST, solicitações Range, APIs ou outros domínios. Não guarda páginas de login, redirecionamentos, respostas no-store ou HTML recebido no lugar de um recurso do jogo. Respostas de autenticação online não são substituídas por uma página antiga. Atualizações removem somente caches de arquivos desse aplicativo/escopo.

**localStorage das missões, moedas, inventário, HUD e preferências não é apagado ou migrado pelo instalador.** O save continua local, sem nuvem. Alguns navegadores/iPhones podem separar o armazenamento da aba e do app instalado; não foi implementada sincronização entre esses contêineres nem entre aparelhos. Não é preciso limpar os dados do navegador para atualizar o cache do jogo.

## Build, distribuição e verificação

`npm run build --prefix t3d` agora também executa `tools/gerar-pwa.cjs`. O gerador versiona referências, calcula a versão do worker pelos arquivos distribuídos e emite `sw.js` a partir de `jogo/sw-base.js`. A ordem é bundle, versões dos scripts e geração da PWA. O processo é determinístico e não embute data/hora ou segredos.

O pacote runtime e o fluxo GitHub Pages incluem manifesto, worker, fallback offline, favicon, ícones e `jogo/pwa.js`. O HTML único embute os favicons e a ajuda de instalação, preservando seu uso local; não tenta instalar a si próprio.

Os testes automatizados verificam manifesto, identidade, URLs de raiz/subdiretório, dimensões PNG, opacidade, hashes, tamanhos ICO e existência dos recursos do shell. Executam o cliente e o service worker em um ambiente instrumentado com Request/Response reais: convite/cancelamento/instalação, instrução iPhone, standalone, arquivo/blob, permissão de worker negada, cache offline, quota, exclusão de login/no-store/redirecionamento, bypass de Range/POST/API, orçamento de cache e atualização somente após escolha explícita. Não são uma execução real de Safari ou Chrome.

Foi feita inspeção visual dos ícones gerados e dos derivados 192/512. A auditoria HTTP da versão publicada compara status, MIME e SHA-256 do manifesto, worker, páginas, scripts e ícones; o resultado fica em `Canyon-Fly-pwa-http.json` entre os artefatos da entrega.

**Limite de verificação:** não foi possível executar o gesto real de adicionar à tela inicial em Android/iPhone nesta sessão. O ambiente não expõe `cua_repl.js` nem ferramenta de controle de navegador. A skill Sites determina: “If cua_repl.js is unavailable, skip browser QA: do not start a preview server, install a browser, or improvise another browser-control path.” Fonte: `skill://plugin_connector_1p_689987207de08191979cf68eca2941c6/sites/SKILL.md`. Assim, instalação no sistema operacional, abertura pelo ícone e aparência final sob cada máscara ainda precisam de homologação em aparelhos reais. Os testes instrumentados e a conferência HTTP não são apresentados como substitutos dessa homologação.
