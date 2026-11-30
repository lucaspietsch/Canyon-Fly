import {U} from '../config.js';
const cache=new WeakMap();
// Mantém 1950 nas ligações entre as vilas; a cidade atual continua em 2026.
export function noCorredorHistorico(M,x,z){const E=M.estrada,Z=M.zonas;if(!E?.pts?.length||!Z)return false;let c=cache.get(M);if(!c||c.pts!==E.pts||c.urbano!==Z.urbano){const s=Z.urbano.filter(u=>u.tipo==='vila'&&/oswaldo|santana|ouro verde/i.test(u.nome)).map(u=>E.proximo(...u.centro)?.s).filter(Number.isFinite);if(s.length<3)return false;c={pts:E.pts,urbano:Z.urbano,de:Math.min(...s)-80*U,ate:Math.max(...s)+150*U};cache.set(M,c);}const q=E.proximo(x,z);return !!q&&q.s>=c.de&&q.s<=c.ate&&q.d<E.BED+20*U;}
