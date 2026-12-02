/* Instalação progressiva: nunca bloqueia a abertura, o save ou o carregamento 3D. */
(function (g) {
  const script = document.currentScript;
  const LINK = "https://canyon-fly-jogavel-pit.contatolucasdesenv.chatgpt.site";
  let base;
  try {
    base = new URL("../", script?.src || new URL("jogo/pwa.js", location.href));
  } catch {
    base = new URL(LINK + "/"); // HTML aberto por blob:/data: continua jogável.
  }
  const media = g.matchMedia?.("(display-mode: standalone)");
  const instalada = () =>
    navigator.standalone === true || media?.matches === true;
  const ios = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const embutido = () =>
    g.CANYONFLY_EMBUTIDO === true || !/^https?:$/.test(location.protocol);
  const segura = () => !embutido() && g.isSecureContext === true;
  let serviceWorker = null;
  try {
    if (segura()) serviceWorker = navigator.serviceWorker || null;
  } catch {}
  let convite = null,
    registro = null,
    modal = null,
    retorno = null,
    atualizarPedido = false,
    recarregando = false,
    erro = null,
    ultimoUpdate = 0,
    instalou = false;
  function atualizaUI() {
    for (const el of document.querySelectorAll("[data-cf-pwa-status]"))
      el.textContent = instalada()
        ? "CanyonFly aberto em modo app."
        : instalou
          ? "Instalação concluída. Abra pelo ícone CanyonFly."
          : embutido()
            ? "Instalação disponível pela versão online."
            : convite
              ? "Pronto para instalar neste aparelho."
              : ios()
                ? "No iPhone, adicione pelo menu Compartilhar do Safari."
                : "Instale pelo menu do navegador ou consulte as instruções.";
    for (const el of document.querySelectorAll("[data-cf-instalar]")) {
      el.textContent =
        instalada() || instalou
          ? "App na tela inicial"
          : convite
            ? "Instalar CanyonFly"
            : "Adicionar à tela inicial";
    }
    for (const el of document.querySelectorAll("[data-cf-pwa-update]"))
      el.hidden = !registro?.waiting;
    document.documentElement.dataset.cfApp = instalada()
      ? "standalone"
      : "browser";
  }
  function fecha() {
    if (!modal) return;
    modal.remove();
    modal = null;
    retorno?.focus?.();
    retorno = null;
  }
  function botao(texto, fn, pai) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.className = "pwa-botao";
    b.onclick = fn;
    pai.append(b);
    return b;
  }
  function abrirAjuda() {
    if (modal) {
      modal.focus?.();
      return;
    }
    retorno = document.activeElement;
    const d = (modal = document.createElement("dialog"));
    d.className = "pwa-ajuda";
    d.dataset.cfPwaAjuda = "";
    d.setAttribute("aria-labelledby", "pwa-titulo");
    const h = document.createElement("h2");
    h.id = "pwa-titulo";
    h.textContent = instalada()
      ? "CanyonFly no seu aparelho"
      : "CanyonFly na tela inicial";
    d.append(h);
    const p = document.createElement("p");
    if (instalou && !instalada())
      p.textContent =
        "A instalação foi concluída. Abra o CanyonFly pelo novo ícone na tela inicial do aparelho.";
    else if (instalada())
      p.textContent =
        "O jogo já está aberto em modo app, sem a barra de endereço. Use o ícone CanyonFly para voltar a jogar.";
    else if (embutido())
      p.textContent =
        "Para instalar, abra a versão online pelo botão abaixo. O HTML baixado continua jogável, mas arquivos locais não podem registrar um aplicativo PWA.";
    else if (!segura())
      p.textContent =
        "Abra o jogo pelo link HTTPS para habilitar a instalação.";
    else if (ios())
      p.textContent =
        "No iPhone ou iPad, abra este link no Safari. Toque em Compartilhar, escolha Adicionar à Tela de Início e confirme Adicionar. Se aparecer Abrir como App, deixe ativado. Depois abra pelo ícone CanyonFly.";
    else
      p.textContent = convite
        ? "Toque em Instalar CanyonFly para confirmar a instalação no navegador. Depois abra pelo novo ícone."
        : "Abra o menu do navegador e escolha Instalar aplicativo ou Adicionar à tela inicial. O nome da opção varia entre Chrome, Samsung Internet e Firefox.";
    d.append(p);
    if (embutido() || !segura()) {
      const a = document.createElement("a");
      a.className = "pwa-botao";
      a.href = LINK;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "Abrir versão instalável";
      d.append(a);
    } else if (convite && !instalada())
      botao("Instalar CanyonFly", instalar, d);
    const orientacao = document.createElement("p");
    orientacao.className = "pwa-secundario";
    orientacao.textContent =
      "Jogue com o celular na horizontal. O Android pode fixar a paisagem; no iPhone, gire o aparelho. Áudio e tela cheia podem precisar de um toque.";
    d.append(orientacao);
    const cache = document.createElement("p");
    cache.className = "pwa-secundario";
    cache.textContent =
      "Na primeira vez, abra com internet. Recursos já carregados podem ficar disponíveis sem conexão. Missões e preferências continuam salvas neste aparelho.";
    d.append(cache);
    if (registro?.waiting) botao("Atualizar e reiniciar o jogo", atualizar, d);
    botao("Fechar", fecha, d);
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      fecha();
    });
    d.addEventListener("pointerdown", (e) => e.stopPropagation());
    d.addEventListener("keydown", (e) => e.stopPropagation());
    document.body.append(d);
    if (d.showModal) d.showModal();
    else {
      d.setAttribute("open", "");
      d.style.cssText = "position:fixed;inset:10%;z-index:2147483647;";
    }
    d.querySelector("button")?.focus();
  }
  async function instalar() {
    if (!convite || instalada() || instalou || embutido()) {
      abrirAjuda();
      return;
    }
    const pedido = convite;
    convite = null;
    try {
      await pedido.prompt();
      const escolha = await pedido.userChoice;
      if (escolha?.outcome === "accepted") fecha();
    } catch {
      abrirAjuda();
    } finally {
      atualizaUI();
    }
  }
  function atualizar() {
    if (!registro?.waiting) return;
    atualizarPedido = true;
    registro.waiting.postMessage({ tipo: "CANYONFLY_ATUALIZAR" });
  }
  function orienta() {
    if (
      instalada() &&
      screen.orientation?.lock &&
      !screen.orientation.type?.startsWith("landscape")
    )
      try {
        Promise.resolve(screen.orientation.lock("landscape")).catch(() => {});
      } catch {}
  }
  async function registrar() {
    if (!segura() || !serviceWorker) {
      atualizaUI();
      return null;
    }
    try {
      registro = await serviceWorker.register(new URL("sw.js", base).href, {
        scope: base.href,
        updateViaCache: "none",
      });
      ultimoUpdate = Date.now();
      registro.addEventListener("updatefound", () => {
        const worker = registro.installing;
        worker?.addEventListener("statechange", atualizaUI);
      });
      atualizaUI();
      return registro;
    } catch (e) {
      erro = String(e.message || e);
      console.warn(
        "[CanyonFly PWA] Instalação continua pelo navegador; cache indisponível.",
        erro,
      );
      return null;
    }
  }
  g.addEventListener("beforeinstallprompt", (e) => {
    if (embutido()) return;
    e.preventDefault();
    convite = e;
    atualizaUI();
  });
  g.addEventListener("appinstalled", () => {
    instalou = true;
    convite = null;
    fecha();
    atualizaUI();
  });
  media?.addEventListener?.("change", atualizaUI);
  serviceWorker?.addEventListener?.("controllerchange", () => {
    atualizaUI();
    if (atualizarPedido && !recarregando) {
      recarregando = true;
      location.reload();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("[data-cf-instalar]")) {
      e.preventDefault();
      convite ? instalar() : abrirAjuda();
    }
    if (e.target.closest?.("[data-cf-pwa-update]")) {
      e.preventDefault();
      atualizar();
    }
  });
  document.addEventListener("pointerdown", orienta, { capture: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && registro && Date.now() - ultimoUpdate > 60000) {
      ultimoUpdate = Date.now();
      registro.update().catch(() => {});
    }
  });
  g.CanyonPWA = {
    abrirAjuda,
    instalar,
    atualizar,
    registrar,
    diagnostico: () => ({
      instalada: !!instalada(),
      instalou,
      ios: ios(),
      segura: segura(),
      embutido: embutido(),
      convite: !!convite,
      worker: registro?.active?.state || null,
      atualizacao: !!registro?.waiting,
      scope: registro?.scope || null,
      erro,
    }),
  };
  atualizaUI();
  if (document.readyState === "complete") registrar();
  else g.addEventListener("load", registrar, { once: true });
})(window);
