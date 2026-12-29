import test from 'node:test';import assert from 'node:assert/strict';
import {ROTEIRO,instantes,escolheVersao} from '../src/mundo/personagens/transformacao-pit.js';
import {grupoDaPlaca} from '../src/mundo/personagens/armadura-pit.js';
import {ARMADURA_PIT} from '../src/visual-config.js';
const placas=['P_bico_L','P_canela_L','P_coxa_fora_R','P_pelve_C','P_peito_L','P_mochila_C','P_ombro_L','P_antebraco_R','P_mao_L','P_elmo_C','P_viseira_C','P_queixo_C'].map(nome=>({nome,grupo:grupoDaPlaca(nome)}));
test('transformação: ordem pés → capacete, capacete fecha por último e tudo trava antes da fusão',()=>{
  const t=instantes(placas);for(let i=1;i<placas.length;i++)assert.ok(t[i]>=t[i-1]-1e-9||placas[i].grupo===placas[i-1].grupo,placas[i].nome);
  assert.equal(Math.max(...t),t.at(-1));assert.ok(Math.max(...t)<ROTEIRO.fusao[0]);assert.ok(Math.min(...t)-ROTEIRO.voo>=0);
  assert.ok(ROTEIRO.total>=3&&ROTEIRO.total<=4);assert.ok(ROTEIRO.volta.total<=1.6);assert.ok(ROTEIRO.volta.placas+ROTEIRO.volta.voo+.06<=ROTEIRO.volta.total);
});
test('transformação: versão curta no ar e em uso repetido; opção sem animação sempre vale',()=>{
  assert.equal(escolheVersao({}),'completa');assert.equal(escolheVersao({noAr:true}),'curta');assert.equal(escolheVersao({modo:'completa',noAr:true}),'curta');assert.equal(escolheVersao({desdeCompleta:10}),'curta');assert.equal(escolheVersao({desdeCompleta:ARMADURA_PIT.transformacao.repeteS+1}),'completa');assert.equal(escolheVersao({modo:'nenhuma',noAr:true}),'nenhuma');assert.ok(ARMADURA_PIT.transformacao.curtaS<=1);
});
