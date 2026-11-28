import { readdir, readFile, writeFile } from 'node:fs/promises';
const dir=new URL('../../data/chefoes/',import.meta.url),imports=[],entries=[];
for(const arquivo of (await readdir(dir)).filter(f=>f.endsWith('.json')).sort()){
  const d=JSON.parse(await readFile(new URL(arquivo,dir),'utf8'));
  if(Array.isArray(d))continue;
  if(!/^[a-z][a-z0-9-]*$/.test(d.id)||!(d.vida>0)||!Array.isArray(d.fases)||!d.fases.length||d.fases.some(f=>!f.ataques||!Object.keys(f.ataques).length))throw Error('Chefão inválido: '+arquivo);
  const nome='c'+imports.length;imports.push(`import ${nome} from './${arquivo}';`);entries.push(`${JSON.stringify(d.id)}: ${nome}`);
}
await writeFile(new URL('index.js',dir),'// Gerado por t3d/scripts/chefoes-build.mjs. Edite os JSONs.\n'+imports.join('\n')+'\nexport const CHEFOES = {'+entries.join(', ')+'};\n');
