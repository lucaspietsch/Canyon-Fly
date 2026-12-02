import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const bundle=new URL('../dist/trolley3d.min.js',import.meta.url),index=new URL('../../index.html',import.meta.url);
const hash=createHash('sha256').update(await readFile(bundle)).digest('hex').slice(0,12);
let html=await readFile(index,'utf8');
if(!/const BUNDLE = "[^"]+";/.test(html))throw new Error('Referência ao bundle não encontrada em index.html');
html=html.replace(/const BUNDLE = "[^"]+";/,'const BUNDLE = "t3d/dist/trolley3d.min.js?v='+hash+'";');
for(const arquivo of ['audio/trilha.js','jogo/abertura.js','jogo/abertura.css','jogo/pwa.js']){
 const versao=createHash('sha256').update(await readFile(new URL('../../'+arquivo,import.meta.url))).digest('hex').slice(0,12);
 const tag=new RegExp('(src|href)="'+arquivo.replaceAll('.','\\.')+'(?:\\?[^\"]*)?"','g');
 html=html.replace(tag,'$1="'+arquivo+'?v='+versao+'"');
}
await writeFile(index,html);
console.log('Versão do jogo: '+hash);
