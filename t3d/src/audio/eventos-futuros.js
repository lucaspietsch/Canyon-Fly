/** Contrato sem arquivos provisórios. O barramento mobilidade.eventos já publica
 * estes estados do escudo/compartimentos/pelotões; novos assets poderão assiná-los. */
export const EVENTOS_AUDIO_FUTUROS = Object.freeze({
  escudo: [
    "escudo:ativacao",
    "escudo:campo",
    "escudo:impacto-leve",
    "escudo:impacto-intenso",
    "escudo:desintegracao",
  ],
  microdrones: [
    "compartimentos:abertura",
    "microdrone:inicializacao",
    "microdrones:preparando",
    "microdrones:em-espera",
    "microdrones:deslocando",
    "microdrones:escaneando",
    "microdrones:hackeando",
    "microdrones:retornando",
    "microdrones:recolhendo",
    "compartimentos:fechamento",
  ],
  ambiente: [
    "ambiente:rio-boi",
    "ambiente:cachoeira",
    "ambiente:corredeira",
    "ambiente:floresta",
    "ambiente:vento-canion",
    "ambiente:fauna",
    "ambiente:veiculo",
    "ambiente:npc",
  ],
});
