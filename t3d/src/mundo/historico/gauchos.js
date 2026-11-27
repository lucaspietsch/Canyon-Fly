import {Group,Mesh,SphereGeometry,CylinderGeometry,TorusGeometry,BoxGeometry,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,DoubleSide} from 'three';
export const GAUCHOS_1950=[
 {id:'anselmo',nome:'Seu Anselmo',papel:'Tropeiro',vila:'santana',camisa:0xc5bda4,bombacha:0x756651,chapeu:0x302a24,lenco:0xe0d8bd,poncho:0x7c7665,barba:true,pele:0xb78360},
 {id:'pedro',nome:'Pedro',papel:'Carpinteiro',vila:'santana',camisa:0xd8cdb6,bombacha:0x3b3c39,chapeu:0x695a44,lenco:0xede2c7,poncho:null,pele:0xd1a17d},
 {id:'joaquim',nome:'Joaquim',papel:'Morador',vila:'santana',camisa:0x776b59,bombacha:0xc2b49a,chapeu:0x38322d,lenco:0xd2c9ae,poncho:0x625447,pele:0x9d7050},
 {id:'ernesto',nome:'Ernesto',papel:'Operário',vila:'ouro-verde',camisa:0xcac0a7,bombacha:0x4a4840,chapeu:0x514a3d,lenco:0xece2c7,poncho:null,pele:0xb58a67},
 {id:'vicente',nome:'Vicente',papel:'Carreteiro',vila:'ouro-verde',camisa:0x827462,bombacha:0xc4b595,chapeu:0x322e29,lenco:0xe9ddc0,poncho:0x827354,barba:true,pele:0xc69872},
 {id:'antonio',nome:'Antônio',papel:'Morador',vila:'ouro-verde',camisa:0xddd3bd,bombacha:0x3b4342,chapeu:0x75634b,lenco:0x8b3c32,poncho:null,pele:0x93654d},
 {id:'francisco',nome:'Francisco',papel:'Tropeiro',vila:'oswaldo-kroeff',camisa:0xd0c7b4,bombacha:0x444339,chapeu:0x282925,lenco:0xe1d5b9,poncho:0x79604a,pele:0xbe8a64},
 {id:'manuel',nome:'Manuel',papel:'Comerciante',vila:'oswaldo-kroeff',camisa:0xa4977e,bombacha:0xd7c8a7,chapeu:0x55432f,lenco:0xf0e4c8,poncho:null,barba:true,pele:0xd0a17e},
 {id:'sebastiao',nome:'Sebastião',papel:'Morador',vila:'oswaldo-kroeff',camisa:0x726759,bombacha:0x343d40,chapeu:0x4a493a,lenco:0xe8dfcc,poncho:0x504d43,pele:0x9c7156}
];
export function criarGaucho(H,d){
 const mat=c=>new MeshStandardMaterial({color:c,roughness:.95}),pele=mat(d.pele||0xb78360),camisa=mat(d.camisa),calca=mat(d.bombacha),couro=mat(0x3c2d22),lenco=mat(d.lenco),pelo=mat(d.barba?0x3a2c24:0x302820),hat=mat(d.chapeu);
 const r=H.pessoa3d({nome:d.nome,x:0,y:0,z:0,yaw:0,camisa,manga:camisa,calca,pele,cabelo:0x34291f,barba:false,oculos:false});r.av.name='gaucho-1950-'+d.id;r.capG.visible=r.ocG.visible=false;r.equip.forEach(o=>o.visible=false);if(r.nome)r.nome.visible=false;
 const oval=(p,m,x,y,z,a,b,c)=>{const o=new Mesh(new SphereGeometry(1,18,12),m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;};
 for(const b of [r.bD,r.bE]){b.mao.traverse(o=>{if(o.isMesh)o.material=pele;});for(const o of b.co.children)if(o.isMesh&&(o.geometry.type==='BoxGeometry'||o.position.y<-.9))o.visible=false;}
 r.estat.forEach(o=>o.visible=false);r.pernasA.grupo.visible=true;for(const q of r.pernasA.quadril){q.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.position.y>-.9)o.visible=false;});oval(q,calca,0,-.45,0,.57,.74,.53);}
 // Guaiaca larga, fivela e lenço: acessórios cotidianos das referências.
 const belt=new Mesh(new CylinderGeometry(.83,.83,.28,28),couro);belt.scale.z=.77;belt.position.y=2.53;r.av.add(belt);const buckle=new Mesh(new BoxGeometry(.31,.22,.06),mat(0xada088));buckle.position.set(0,2.54,.68);r.av.add(buckle);
 for(const s of [-1,1]){const tail=oval(r.av,lenco,s*.17,3.98,.68,.11,.47,.045);tail.rotation.z=s*.28;}oval(r.av,lenco,0,4.27,.60,.20,.13,.14);
 const brim=new Mesh(new CylinderGeometry(1.39,1.39,.10,36),hat);brim.position.y=.76;brim.scale.z=.84;r.cab.add(brim);oval(r.cab,hat,0,1.00,-.04,.88,.39,.74);const band=new Mesh(new CylinderGeometry(.89,.89,.12,32),couro);band.position.y=.91;band.scale.z=.84;r.cab.add(band);
 for(const s of [-1,1]){const m=oval(r.cab,pelo,s*.18,-.34,.81,.24,.07,.07);m.rotation.z=-s*.20;}if(d.barba)oval(r.cab,pelo,0,-.74,.45,.45,.44,.34);
 if(d.poncho){/* PALA (corrigido a pedido do Lucas): um pano só que cai dos ombros, arredondado — antes eram placas retas nos ombros e painéis lisos (ficava quadrado).
   Elipse que abre do pescoço até os ombros (caimento suave para os lados) e desce reta até a barra, com ondas leves, duas listras creme e franja. */
  const g=new Group();g.name='pala-gaucho';r.tronco.add(g);const C=pele.color.constructor,cor=new C(d.poncho),cream=new C(0xcebea0),escuro=new C(d.poncho).multiplyScalar(.82);
  const NA=40,NR=30,ring=[];for(let j=0;j<=NR;j++){const t=j/NR,k=t<.2?Math.sin(t/.2*Math.PI/2):1,row=[];for(let a=0;a<=NA;a++){const th=a/NA*Math.PI*2,c=Math.cos(th),sn=Math.sin(th);
    const rx=(.40+(1.52-.40)*k)*(1+.07*t),rz=(.34+(.94-.34)*k)*(1+.05*t)+Math.sin(th*7)*.025*t,y=2.32-t*3.15-c*c*.30*Math.min(1,t/.2)*(1-.2*t);row.push([c*rx,y,sn*rz]);}ring.push(row);}
  const positions=[],colors=[];for(let j=0;j<NR;j++){const t=(j+.5)/NR,cc=(t>.6&&t<.65)||(t>.72&&t<.77)?cream:(t>.92?escuro:cor);for(let a=0;a<NA;a++){for(const p of [ring[j][a],ring[j+1][a],ring[j][a+1],ring[j][a+1],ring[j+1][a],ring[j+1][a+1]]){positions.push(...p);colors.push(cc.r,cc.g,cc.b);}}}
  const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(positions,3));geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.computeVertexNormals();g.add(new Mesh(geo,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:1})));
  const fr=mat(0xb7a98e);for(let a=0;a<NA;a++){const p=ring[NR][a],f=new Mesh(new CylinderGeometry(.013,.009,.2,4),fr);f.position.set(p[0],p[1]-.1,p[2]);g.add(f);}}
 function tick(t,andando=false){r.cab.rotation.y=Math.sin(t*.45)*.08;r.tronco.rotation.z=Math.sin(t*.8)*.008;for(const [i,q]of r.pernasA.quadril.entries())q.rotation.x=andando?Math.sin(t*5+i*Math.PI)*.25:0;r.bD.pv.rotation.set(andando?Math.sin(t*5)*.22:.05,0,-.08);r.bE.pv.rotation.set(andando?-Math.sin(t*5)*.22:.05,0,.08);r.bD.co.rotation.x=r.bE.co.rotation.x=-.2;}
 const geos=new Map(),mats=new Map();r.av.traverse(o=>{if(o.isMesh){if(!geos.has(o.geometry))geos.set(o.geometry,o.geometry.clone());o.geometry=geos.get(o.geometry);const source=Array.isArray(o.material)?o.material:[o.material];const clone=source.map(m=>{if(!mats.has(m))mats.set(m,m.clone());return mats.get(m);});o.material=Array.isArray(o.material)?clone:clone[0];}});
 tick(0);return{rig:r,g:r.av,tick,dispose(){r.av.removeFromParent();for(const g of geos.values())g.dispose();for(const m of mats.values())m.dispose();}};
}
