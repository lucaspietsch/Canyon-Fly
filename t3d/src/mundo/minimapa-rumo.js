// Só considera o rumo horizontal. Pitch, roll e câmera não entram na bússola.
export function suavizaRumo(atual,alvo,dt){if(!Number.isFinite(atual))return alvo;return atual+Math.atan2(Math.sin(alvo-atual),Math.cos(alvo-atual))*(1-Math.exp(-dt*8));}
export function baseRumo(rumo,norte,fixo=false){const f=fixo?norte:[Math.sin(rumo),Math.cos(rumo)];return{f,r:[-f[1],f[0]]};}
