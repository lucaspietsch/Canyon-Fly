const NOMES={tipo:'Trocar holo',hack:'Hackear',tempo:'Parar tempo',chao:'Bater no chão',labia:'Lábia',golpe:'Golpe',voo:'Voar',rugido:'Rugido',granada:'Granada',oculos:'Óculos',choque:'Choque',avalanche:'Avalanche',lama:'Lama',gelo:'Gelo',combo:'Vapor',crescer:'Crescer',curto:'Grito',capoeira:'Capoeira',rasteira:'Rasteira',adaga:'Adaga',cavalo:'Cavalo',lobo:'Lobisomem',prata:'Balas de prata',volta:'Forma humana',tempestade:'Tempestade'};
const acao=(id,nome,code,segurar=false)=>({id,nome,code,segurar});
export function acoesMobile({id,def,transformado=false,voando=false,forma='humano',montado=false,enxame=false,tipo='clones',especial=false,mach=false}={}){
 if(id==='pit'){
  const a=[acao('ataques','Ataques',null),acao('forma',transformado?'Forma humana':'Transformar','KeyJ'),acao('voo',voando?'Pousar':'Voar',voando?'KeyL':'KeyG')];
  if(voando)a.push({...acao('subir','Subir','KeyW',true),padraoOculto:true},{...acao('descer','Descer','KeyS',true),padraoOculto:true},acao('hiper',mach?'Mach 3':'Acelerar','Space',true),acao('turbo','Turbo 3×',null));
  else a.push(acao('pular','Pular','Space',true));
  a.push(acao('poder',enxame?'Lançar enxame':tipo==='enxame'?'Invocar enxame':'Holograma','KeyQ'),acao('tipo','Trocar holograma','Digit1'),acao('hack','Hackear','KeyR'),acao('escudo','Nano Shield','KeyF'),acao('tempo','Parar tempo','KeyT'));
  for(const x of a)if(['poder','tipo','hack','tempo','escudo'].includes(x.id))x.ataque=true;return a;
 }
 if(id==='gauderio'&&forma==='lobo')return[acao('poder','Garras','KeyA'),acao('esquerda','Garra esq.','KeyS'),acao('direita','Garra dir.','KeyD'),acao('uivo','Uivo','KeyF'),acao('forma','Forma humana','KeyJ'),acao('pular','Pular','Space',true)];
 const a=def?[acao('poder',id==='gauderio'?'Revólver':def.nome.replace(/ d[eo] .*$| do .*$/,''),'KeyA',true)]:[];
 for(const [nome,code]of Object.entries(def?.teclas||{})){if(id==='gauderio'&&nome==='volta')continue;a.push(acao(nome,nome==='cavalo'&&montado?'Apear':NOMES[nome]||nome,code));}
 a.push(acao('pular','Pular','Space',true));if(especial)a.push(acao('especial','Especial','KeyH'));return a;
}
