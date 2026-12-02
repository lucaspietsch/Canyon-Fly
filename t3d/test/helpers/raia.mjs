import {Group,Mesh,BoxGeometry,MeshStandardMaterial,CylinderGeometry} from 'three';
import {latLonParaMundo} from '../../src/mundo/resgate/kml.js';
import {VILA_POLI} from '../../src/mundo/lugares/santana-vila.js';
// Canvas sem rasterização e rig de teste: os modelos históricos/acessórios são os reais.
export function preparaDOM(){
 const noop=()=>{},grad={addColorStop:noop};const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:()=>({width:20}),getImageData:()=>({data:new Uint8ClampedArray(4)})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:128,height:128,getContext:()=>ctx})};globalThis.localStorage={getItem(){return null;},setItem(){},removeItem(){}};
}
function pessoa3d({camisa}){
 const av=new Group(),tronco=new Group(),cab=new Group(),capG=new Group(),ocG=new Group(),grupo=new Group();av.add(tronco,grupo);tronco.add(cab);cab.add(capG,ocG);tronco.add(new Mesh(new CylinderGeometry(.6,.6,2,8),camisa));
 const arm=()=>{const pv=new Group(),co=new Group(),mao=new Group();tronco.add(pv);pv.add(co);co.add(mao);return {pv,co,mao};},bD=arm(),bE=arm(),quadril=[],joelho=[];
 for(const x of [-.4,.4]){const q=new Group(),j=new Group(),boot=new Group();boot.position.y=-1.1;boot.add(new Mesh(new BoxGeometry(.4,.2,.7),new MeshStandardMaterial()));q.position.x=x;grupo.add(q);q.add(j);j.add(boot);quadril.push(q);joelho.push(j);}
 return {av,tronco,cab,capG,ocG,equip:[],estat:[],pernasA:{grupo,quadril,joelho},bD,bE};
}
export function mundoRaia(){
 const poli=VILA_POLI.map(p=>latLonParaMundo(...p)),c=poli[0],M={cen:{grupo:new Group(),colisores:[],hotspots:[],relevo:()=>0,chao:()=>0},H:{pessoa3d,desempenho:{leve:true}},estrada:{pts:Array.from({length:20},(_,i)=>[c[0]+i*10,c[1]]),BED:4},zonas:{S:{urbano:[]},bloqueios:[]},vegetacao:{base:{excluir:[]},solicitaRegeneracao(){}},kml:{S:{poligonos:[{nome:'Vila Santana',T:[0,0]}]}},ciclo:{hora:()=>12},transformacao:{aoEpoca(){}},ctx:{mostraAviso(){}},lugares:{S:{antigo:false}}};return {M,poli};
}
