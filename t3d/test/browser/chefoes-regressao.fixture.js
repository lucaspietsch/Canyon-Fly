import { Group } from 'three';
import { criarChefoes } from '../../src/mundo/lendas/chefoes.js';
import { criarStatus } from '../../src/mundo/poderes/status.js';
import boitata from '../../../data/chefoes/boitata.json';
import lobisomem from '../../../data/chefoes/lobisomem.json';
export function verifica(){
  const alvos=[],M={cen:{grupo:new Group(),chao:()=>0},personagens:{ativo:'gauderio'},
    poderes:{S:{},gauderio:{forma:()=> 'lobo'},registra:a=>{alvos.push(a);return a;},remove:a=>{const i=alvos.indexOf(a);if(i>=0)alvos.splice(i,1);}},
    ciclo:{hora:()=>0,estado:{moonFrac:1},diaSemana:()=>5},lugares:{epoca:()=> '1950'},missoes:{emite(){}},ctx:{mostraAviso(){},teleporta(){}},terminal:{msg(){}}};
  const L={save:{itens:{}},seguro:()=>false,suspendeOlaria(){},revela(){},quieto:0,tempestade:0,tempo:0,encruzilhadas:()=>[]};
  M.lendas=L;M.status=criarStatus(M);L.chefes=criarChefoes(M,{boitata,lobisomem},L);
  L.chefes.inicia('boitata',{x:0,z:0},{forca:true});
  let a=L.chefes.atual;L.chefes.acerta(9999,'prata');const furia=a.hp;
  L.chefes.tick(.1,{x:30,z:0});L.chefes.tick(2.1,{x:30,z:0});
  const p=a.pos(),r=a.ataque.rumo,j={x:p.x+Math.sin(r)*2.94,z:p.z+Math.cos(r)*2.94};
  L.chefes.tick(1.6,j);const danoFogo=500-M.status.S.vida;
  M.status.dano(1000);const derrota=L.chefes.S.ultimo?.resultado;
  M.status.cura(500);L.chefes.inicia('lobisomem',{x:0,z:0},{forca:true});a=L.chefes.atual;
  L.chefes.acerta(25,'fogo');const atordoa=a.stun;L.chefes.termina('libertado');
  return {furia,danoFogo,derrota,atordoa,alvos:alvos.length};
}
window.verificaChefoes=verifica;
