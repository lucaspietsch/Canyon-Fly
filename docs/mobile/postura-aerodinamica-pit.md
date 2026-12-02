# Pit — postura aerodinâmica e rolagem corporal

Atualização de 2 de dezembro de 2026, complementar ao sistema de voo existente.

O voo rápido normal e Mach 3 usam a mesma base de bruços: corpo horizontal, peito para baixo, costas para cima, pernas estendidas e cabeça voltada ao deslocamento. A rotação dos braços continua interpolada em estado próprio para que a pose terrestre escrita a cada quadro não interrompa sua transição. A cabeça também é compensada para olhar para a frente em vez de permanecer voltada ao chão.

A rolagem agora usa o eixo local que vai dos pés à cabeça, identificado no rig do Pit como **+Y**. O peito/rosto têm referência **+Z**, e o braço direito está em **−X**. A composição é `rumo × postura de bruços/pitch × roll local`, usando quaternions normalizados. Girar sobre o +Z do peito, como antes, não era rolagem longitudinal. Os testes verificam os eixos transformados e a altura dos ombros nos dois sentidos.

A intensidade vem da mudança efetiva de direção entre amostras do deslocamento, ponderada pela velocidade, e não da orientação da câmera ou do valor bruto do manche. Curvas suaves, moderadas e intensas produzem aproximadamente 5–15°, 15–25° e 25–40° nos cenários de referência. O padrão máximo é 40°, com limite configurável até 45°. Ao encerrar a curva, o roll retorna a zero progressivamente. Teleportes/respawns e mudanças de ângulo perto de ±π são tratados para não provocar uma volta completa.

O pitch acompanha a velocidade vertical efetiva, com limite de 25° para cima/baixo em relação à base horizontal. Combina-se com o roll sem alterar o eixo frontal da rolagem. A inversão do manche continua afetando o controle físico existente; a animação observa o movimento que realmente ocorreu.

Pairar, preparação e decolagem vertical conservam o corpo em pé. A transição de avanço aéreo começa após 40 km/h horizontais e atinge a base horizontal a partir de 80 km/h, com interpolação temporal adicional. Isso preserva a subida puramente vertical e evita inclinar o corpo só por haver velocidade vertical. Na desaceleração até pairar, no pouso e ao voltar à forma humana, a pose retorna suavemente ao neutro. A atualização de retorno continua mesmo depois que o poder robótico é desativado, evitando deixar o corpo preso na última orientação aérea.

## Configurações

Em **Menu → Configurações → Controles · Pilotagem aérea**, e também no painel de pilotagem do joystick no editor HUD:

| Ajuste | Padrão | Intervalo |
|---|---:|---:|
| Rolagem máxima | 40° | 0–45° |
| Suavização da rolagem | 0,22 s | 0,05–1 s |
| Velocidade de retorno neutro | 5/s | 1–12/s |
| Intensidade da inclinação vertical | 0,65 | 0–1,5 |
| Suavização da postura aerodinâmica | 0,28 s | 0,05–1 s |

Valores maiores de suavização produzem transições mais lentas. A velocidade de retorno maior recentraliza o corpo mais depressa. As preferências usam a chave existente `canyonfly:pilotagem:v1`, com migração dos valores antigos e preservação da inversão/sensibilidades. Alterar um campo no menu consulta os valores atuais para não sobrescrever ajustes feitos pelo editor HUD. Os cinco controles novos são visuais: não alteram o resultado de `pilota()`.

## Separação das responsabilidades

- `pit-postura.js`: estado de animação independente; lê posições em metros e calcula rumo visual, postura, pitch, roll e quaternion. Não escreve no personagem físico ou na câmera.
- `pit-voo.js`: aplica o quaternion na raiz **visual** `A.av`, nas articulações e na cabeça. Essa raiz já é separada do controlador físico `W/J`; não houve necessidade de mudar a hierarquia dos ossos ou dos acessórios. Propulsores, portas e escudo articulado continuam presos às mesmas peças.
- `andar.js`: expõe as preferências atuais, incluindo rascunho do editor, sem mudar a câmera nem o cálculo da trajetória.
- `pit.js`: permite terminar a animação de retorno depois da destransformação.
- `pit-pose.js`: mantém o export do ângulo-base para consumidores existentes, agora com base horizontal igual no voo rápido normal e Mach 3.

A câmera continua usando posição, rumo e altura físicos, com horizonte estável. Observar ao redor ou mudar `camYaw` para olhar para trás não troca a trajetória, velocidade nem o roll real. Os comandos de câmera, HUD, inversão do manche, sensibilidade touchscreen, colisões, limites de 4.000 km/h/400 km/h verticais, missões, poderes e os 33 sons permanecem no sistema existente.

## Verificação e limites

Foram adicionados testes de orientação dos eixos, peito/costas, ombros nos dois sentidos, pitch+roll, faixas de intensidade, retorno suave, desaceleração, decolagem, pouso, destransformação, migração/persistência, edição individual, ±π, teleporte e passos de 120/60/30/10 FPS e 0,3 s. Isso verifica estabilidade numérica em passos grandes, não mede FPS num aparelho.

Testes de integração executam o `criarPit` real com objetos Three.js: verificam orientação da cabeça e dos jatos, quatro combinações de curva/subida/mergulho, resistência à reescrita da pose terrestre, retorno humano e ausência de alterações nos dados físicos e na câmera. A suíte anterior de áudio, Nano Shield, hacking, mapas, missões e controles também é executada.

Não houve inspeção visual interativa nem teste físico em iPhone/Android nesta sessão: a ferramenta de navegador do ambiente não estava disponível. A composição geométrica e as integrações foram verificadas em Node/Three.js; a percepção visual e a ergonomia no aparelho ainda precisam de validação em jogo. Não há novas malhas, efeitos de pós-processamento ou passes gráficos: apenas um pequeno estado de animação, três quaternions reutilizados e atualizações das articulações já existentes.
