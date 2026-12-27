/* ============================================================================================================
   CONFIGURAÇÃO VISUAL DO CANYONFLY: todos os valores visuais ajustáveis ficam AQUI.
   Três níveis: baixo · medio · alto. O nível vem da qualidade escolhida no menu (Configurações → Qualidade visual,
   salva em localStorage "sgv:qualidade": baixa | media | alta) ou de ?q=baixa|media|alta no link.
   Assets: nenhum arquivo externo. Texturas de detalhe são geradas por código no carregamento (ruído próprio).

   Etapas do plano visual (cada uma acrescenta o seu bloco):
   • Visual 1 — materiais e luz: tone mapping, luz do céu (IBL), sombras em cascata e detalhe PBR.
   ============================================================================================================ */

export const NIVEIS_VISUAIS = {
  baixo: {
    /* tone mapping: "ACES" (contraste cinematográfico, quentes saturados) · "AgX" (mais neutro) · "nenhum" */
    toneMapping: "ACES",
    exposicao: 1.05,               // brilho geral depois do tone mapping
    ibl: {
      ligado: false,               // luz ambiente vinda do céu (PMREM do próprio céu); desligada no baixo
      intensidade: 0,
      intervaloS: 6,
      reducaoHemisferio: 0,        // quanto a luz de hemisfério antiga é reduzida quando o IBL entra (0–1)
      reducaoAmbiente: 0
    },
    sol: 1,                        // multiplicador da luz direta do sol sobre o valor do ciclo do dia
    sombras: {
      cascatas: 0,                 // 0 = mantém a sombra única em volta do jogador (como antes)
      casasProjetam: false,        // casas, cercas e objetos do cenário também projetam sombra (mais caro)
      mapa: 1024,
      distanciaM: 0,
      suavidade: 2,
      transicaoSuave: false        // mistura entre cascatas (o modo do three deixa a sombra fraca nesta cena; fica desligado)
    },
    detalhe: {
      ligado: false,               // detalhe PBR gerado por código (relevo fino, rugosidade e oclusão por ruído)
      triplanar: false,
      escalaM: 1.4,                // tamanho do grão principal, em metros
      forcaNormal: 0,
      variacaoRugosidade: 0,
      oclusao: 0
    }
  },
  medio: {
    toneMapping: "ACES",
    exposicao: 1.05,
    ibl: { ligado: true, intensidade: .3, intervaloS: 5, reducaoHemisferio: .7, reducaoAmbiente: .75 },
    sol: 1.3,
    sombras: { cascatas: 2, mapa: 1536, distanciaM: 260, suavidade: 1.4, transicaoSuave: false, casasProjetam: false },
    detalhe: { ligado: true, triplanar: false, escalaM: 2.2, forcaNormal: .22, variacaoRugosidade: .18, oclusao: .08 }
  },
  alto: {
    toneMapping: "ACES",
    exposicao: 1.05,
    ibl: { ligado: true, intensidade: .32, intervaloS: 3, reducaoHemisferio: .7, reducaoAmbiente: .75 },
    sol: 1.35,
    sombras: { cascatas: 3, mapa: 2048, distanciaM: 520, suavidade: 1.4, transicaoSuave: false, casasProjetam: true },
    detalhe: { ligado: true, triplanar: true, escalaM: 2.2, forcaNormal: .28, variacaoRugosidade: .22, oclusao: .1 }
  }
};

/* qualidade do jogo (baixa/media/alta) → nível visual */
export function nivelVisual(qualidade){
  const q = qualidade === "baixa" ? "baixo" : qualidade === "alta" ? "alto" : "medio";
  return { nome: q, ...NIVEIS_VISUAIS[q] };
}
