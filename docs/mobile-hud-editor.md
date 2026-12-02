# Editor da HUD mobile

Abra **Personalizar HUD** pelo menu ou pelo ícone fixo de ajustes junto aos botões de menu e tela cheia. Esse acesso de recuperação não pertence ao layout editável: continua disponível mesmo com todos os controles ocultos.

O cenário permanece visível e pausado enquanto o editor está aberto. Toque ou clique num controle para selecioná-lo; arraste livremente, inclusive na diagonal. Os eventos são interceptados antes dos listeners das habilidades. O arraste usa Pointer Events, captura do ponteiro e coordenadas normalizadas (0 a 1).

Cada elemento tem posição X/Y, tamanho, opacidade, visibilidade, nome opcional e bloqueio de posição. A lixeira oculta o controle; **Adicionar botão → Botões disponíveis** permite clicar ou arrastar para devolvê-lo à tela. Nenhuma função da habilidade é apagada.

A barra superior oferece Salvar, Cancelar, Desfazer, Refazer, Adicionar botão, Restaurar padrão, Testar HUD e alternância entre prévia terrestre e aérea. A alternância só altera a prévia: não transforma o personagem nem ativa o voo. Testar HUD libera a jogabilidade com o rascunho e mantém um botão para voltar ao editor.

Salvar persiste em `localStorage`, chave `canyonfly:hud-mobile:v2`. Joystick, velocímetro, menu, tela cheia, estado, interação e legenda são comuns; habilidades ficam em perfis por personagem e modo terrestre/aéreo. Cancelar descarta o rascunho, inclusive após desfazer, refazer ou restaurar. Ao girar a tela, as coordenadas são recalculadas e limitadas à área útil, respeitando os insets seguros.

O padrão usa arcos com prioridade de alcance, joystick aproximadamente 30% maior em paisagem, SVGs locais, sem legendas internas. Nomes aparecem no menu de comandos, na pressão prolongada ou quando habilitados individualmente. A HUD consulta os estados e recargas existentes; não cria tempos, custos ou habilidades novos. O mapeamento analógico é exclusivo do toque; teclado, física e poderes existentes são preservados.

Teste de aceitação: `node t3d/test/browser/hud-editor-game.cjs`. Exercita mouse e toque, joystick da esquerda para a direita, habilidade arrastada, remoção/reinserção, propriedades independentes, bloqueio, nomes, desfazer/refazer, pausa, prévia, teste, cancelar, salvamento e recuperação após reiniciar o jogo, e jogabilidade multitoque com o layout salvo.
