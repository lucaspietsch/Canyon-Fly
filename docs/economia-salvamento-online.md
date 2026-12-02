# Pinhões, salvamento e evolução online do CanyonFly

## Implementado nesta versão

As missões continuam em `canyonfly:missoes:v1`, no localStorage. A extensão `economia` guarda saldo, total ganho/gasto, recibos por missão e inventário. Conclusão e recompensa são persistidas no mesmo registro; compra e débito também. Uma falha ao salvar uma compra desfaz o débito e a aquisição em memória. O progresso da etapa ativa é preservado durante a migração da carteira e continua sendo retomado pelo diretor de missões.

Moeda: **Pinhões**, compartilhada entre os personagens deste jogador. Recompensa padrão: 100; principais: 100, secundárias: 80, lendas: 200, pinheirais: 150. `recompensas.moedas` permite um valor próprio por missão. Conteúdo em breve não paga. Cada ID tem um recibo permanente: replay, eventos repetidos, reinício e reset de depuração das missões não duplicam a recompensa. Conclusões anteriores, exceto desbloqueios marcados como debug, recebem o crédito inicial uma vez. O tesouro e as regras antigas de `lendas.save.moeda` não são alterados por esta moeda nova.

Acesso: menu mobile → Loja e inventário; na tela de missões, botão Loja e inventário; nas configurações, mesmo botão. A loja mostra saldo, catálogo, custo, itens adquiridos e salvamento local. Compras de itens únicos bloqueiam duplicação, saldo negativo e IDs inexistentes. Há Salvar agora para missões, saldo e inventário.

Os móveis e roupas são aquisições para a futura personalização de casas e avatares. As armas são de coleção, sem alterar poderes, dano ou controles de combate. A tela avisa isso antes da compra. Nesta entrega não há equipamento de roupas, construção de casas, novas armas funcionais, pagamento real, autenticação de jogadores, sincronização em nuvem ou multiplayer.

O salvamento local pertence ao endereço/origem e ao navegador. Limpar dados, modo privado, desinstalar ou trocar de aparelho pode removê-lo. Um HTML local e o site publicado têm armazenamentos separados. Não se trata de salvamento na nuvem.

## Próxima camada: perfil do CanyonFly

Criar conta estável do jogador, separada das credenciais de teste e do acesso privado ao site. Perfil proposto: ID, versão do esquema, avatar, missões/checkpoints/escolhas, inventário, saldo, recibos, casa/lote, decoração, região/época e revisão do save. Configurações de resolução/HUD continuam preferencialmente locais por aparelho.

Servidor e banco de dados: validar conclusão, saldo e compra em transações; chave única `(player_id, mission_id)` evita pagamento duplo; débito e entrega do item ocorrem juntos. Requisições repetidas precisam de IDs idempotentes. O saldo enviado pelo cliente não é prova de recompensa. O save local atual é importável como progresso de migração validado, não como autoridade financeira no multiplayer.

Para jogar offline, enfileirar eventos com revisão e sincronizar quando reconectar. Não resolver conflitos de moeda somando dois saldos nem aceitando apenas o arquivo mais recente. Reconciliar recibos e transações pelo servidor. Fazer backups do banco e migrações versionadas antes de trocar esquema.

## App Store e Google Play

O jogo Three.js pode ser empacotado num aplicativo com runtime web nativo, por exemplo Capacitor. É preciso gerar builds iOS/Android, integrar recursos nativos, testar WebGL/memória/controles em aparelhos físicos e cumprir a revisão de cada loja. Empacotar não garante aprovação nem aumento de FPS.

A loja distribui o aplicativo; nossa conta/servidor conserva o progresso entre web, iOS, Android e PC. GameKit/iCloud e Google Play Games Saved Games são opções de integração por plataforma; não unificam automaticamente as duas contas e seus saves. É necessário vincular identidades ao mesmo perfil do CanyonFly.

Pinhões ganhos em missões não exigem uma transação de dinheiro real. Se futuramente vender moeda ou bens digitais, integrar e validar compras conforme as regras da Apple e do Google aplicáveis à região/programa. Creditar compras reais apenas após validação de transações, com tratamento de estorno e reentrega idempotente.

## Mundo aberto compartilhado

Primeiro protótipo: criação de avatar e encontro na praça com uma meta inicial de 8–16 pessoas por sala, sujeita a testes. Aproveitar geometrias e animações existentes. Aparência parametrizada: cabelo, pele, rosto, pilchas, cores e acessórios, com limites de escala e colisão consistentes.

Servidor em tempo real, por exemplo Node.js + Colyseus, mantém salas, presença e estado autorizado. O cliente envia comandos; servidor valida movimento, poderes, missões, moedas e propriedade de itens. Renderização permanece no aparelho, com interpolação e predição para suavidade. Dados enviados: posição, orientação, animação e ações; o mapa não é reenviado a cada quadro.

Dividir o município em áreas de interesse: centro, vilas, cânions e interiores. Cada cliente recebe jogadores/eventos próximos e usa LOD/instâncias; área 1950 e área 2026 devem ter estados/salas coerentes por época. Casas: lotes vinculados ao dono e interiores em instâncias, com permissão de visitas/edição. Isso preserva ruas e reduz custo em celulares fracos.

Ordem sugerida: conta e save em nuvem → avatar próprio → encontro online na praça → emotes/chat/convites → casas e decoração → missões cooperativas → expansão de regiões e eventos. Não prometer um MMO de grande escala antes de medir servidor, rede, FPS e memória.

## Fontes oficiais consultadas

- Apple, GameKit e salvamento iCloud: https://developer.apple.com/documentation/gamekit/saving-the-player-s-game-data-to-an-icloud-account
- Android, Cloud save / Saved Games: https://developer.android.com/games/pgs/savedgames
- Capacitor e jogos WebGL: https://capacitorjs.com/docs/guides/games
- Colyseus, salas e sincronização: https://docs.colyseus.io/
- Regras de compras Apple: https://developer.apple.com/app-store/review/guidelines/
- Regras de pagamentos Google Play: https://support.google.com/googleplay/android-developer/answer/9858738
