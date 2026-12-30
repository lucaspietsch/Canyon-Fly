const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),esbuild=require(path.join(root,'t3d/node_modules/esbuild')),out=path.resolve(process.argv[2]||path.join(root,'../artifacts/Canyon-Fly-jogavel.html'));
fs.mkdirSync(path.dirname(out),{recursive:true});
const result=esbuild.buildSync({entryPoints:[path.join(root,'t3d/src/trolley3d.js')],bundle:true,format:'iife',globalName:'Trolley3D',minify:true,write:false});
let bundle=result.outputFiles[0].text;
// O arquivo único fornece os mesmos recursos por fetch local em memória.
const old='/^https?:/.test(location.protocol)';let n=bundle.split(old).length-1;if(n!==2)throw Error('Esperados 2 guardas de protocolo, encontrados '+n);
bundle=bundle.split(old).join('(/^https?:/.test(location.protocol)||window.CANYONFLY_EMBUTIDO===true)');
const assets={};function add(file,key){assets[key]={mime:(key.endsWith('.mp3')||key.startsWith('audio/pit/'))?'audio/mpeg':key.endsWith('.webp')?'image/webp':key.endsWith('.png')?'image/png':/\.jpe?g$/.test(key)?'image/jpeg':key.endsWith('.json')?'application/json':key.endsWith('.kml')?'application/vnd.google-earth.kml+xml':key.endsWith('.js')?'text/javascript':'application/octet-stream',b64:fs.readFileSync(file).toString('base64')};}
function walk(dir,prefix){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const key=prefix+'/'+e.name,p=path.join(dir,e.name);if(e.isDirectory())walk(p,key);else if(prefix==='audio/pit'||/\.(mp3|json|bin|kml)$/.test(e.name))add(p,key);}}
walk(root+'/data','data');walk(root+'/audio','audio');for(const nome of fs.readdirSync(root+'/assets/personagens'))if(nome.endsWith('.glb'))add(path.join(root,'assets/personagens',nome),'assets/personagens/'+nome);for(const nome of fs.readdirSync(root+'/icones'))if(/^raia-1950\.(webp|png|jpe?g)$/.test(nome))add(path.join(root,'icones',nome),'icones/'+nome);assets['t3d/dist/trolley3d.min.js']={mime:'text/javascript',b64:Buffer.from(bundle).toString('base64')};
const bootstrap=`<script>\nwindow.CANYONFLY_EMBUTIDO=true;\ntry{if(!localStorage.getItem('canyonfly:resolucao'))localStorage.setItem('canyonfly:resolucao','baixa');}catch{}\n(()=>{\n const recursos=${JSON.stringify(assets)},urls=new Map(),fetchOriginal=window.fetch.bind(window);\n const chave=input=>{let u=typeof input==='string'?input:input instanceof URL?input.href:input.url;try{u=decodeURIComponent(new URL(u,document.baseURI).pathname);}catch{}for(const dir of ['data/','audio/','t3d/','assets/']){const i=u.indexOf('/'+dir);if(i>=0)return u.slice(i+1);if(u.startsWith(dir))return u;}return u;};\n function bytes(a){const s=atob(a.b64),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;}\n window.CANYONFLY_ASSET_URL=k=>{if(urls.has(k))return urls.get(k);const a=recursos[k];if(!a)throw Error('Recurso não incluído: '+k);const u=URL.createObjectURL(new Blob([bytes(a)],{type:a.mime}));urls.set(k,u);return u;};\n window.fetch=async(input,options)=>{const k=chave(input),a=recursos[k];if(a){const b=bytes(a);return new Response(b,{status:200,headers:{'Content-Type':a.mime,'Content-Length':String(b.length)}});}const u=String(input);if(u.startsWith('blob:')||u.startsWith('data:'))return fetchOriginal(input,options);throw new TypeError('Recurso ausente no HTML: '+k);};\n window.CANYONFLY_ARQUIVOS=Object.keys(recursos);\n})();\n</script>`;
let audio=fs.readFileSync(root+'/audio/trilha.js','utf8').replace("new URL((id==='ambiente'?'canyon-drift':id)+'.mp3',base).href","window.CANYONFLY_ASSET_URL('audio/'+(id==='ambiente'?'canyon-drift':id)+'.mp3')");
let html=fs.readFileSync(root+'/index.html','utf8');html=html.replace(/<link rel="manifest"[^>]*>\n?/,'').replace(/<link rel="apple-touch-icon"[^>]*>\n?/g,'');
html=html.replace(/(<link rel="icon"[^>]*href=")([^"?]+)(?:\?[^"]*)?("[^>]*>)/g,(_,a,p,b)=>a+'data:'+(p.endsWith('.ico')?'image/x-icon':'image/png')+';base64,'+fs.readFileSync(path.join(root,p)).toString('base64')+b);
html=html.replace(/<script src="jogo\/pwa\.js(?:\?[^"]*)?"><\/script>/,'<script>'+fs.readFileSync(root+'/jogo/pwa.js','utf8')+'</script>');
html=html.replace('<title>CanyonFly</title>','<title>CanyonFly — HTML jogável</title>');
const fundo='data:image/webp;base64,'+fs.readFileSync(root+'/icones/abertura-canyon.webp').toString('base64');
const cssAbertura=fs.readFileSync(root+'/jogo/abertura.css','utf8').replace('../icones/abertura-canyon.webp',fundo);
html=html.replace(/<link rel="stylesheet" href="jogo\/abertura\.css(?:\?[^"]*)?">/,'<style>'+cssAbertura+'</style>');
html=html.replace(/<script src="jogo\/abertura\.js(?:\?[^"]*)?"><\/script>/,'<script>'+fs.readFileSync(root+'/jogo/abertura.js','utf8')+'</script>');

html=html.replace(/<script src="audio\/trilha\.js(?:\?[^"]*)?"><\/script>/,bootstrap+'\n<script>\n'+audio+'\n</script>');
html=html.replace('<option value="baixa">','<option value="baixa" selected>');
html=html.replace('— abra por um servidor (Live Server / npx serve), não direto do arquivo.','— tente abrir o HTML em uma aba do Firefox ou Chrome atualizado.');
html=html.replaceAll('Baixando o jogo','Carregando o jogo');
html=html.replace('setas andam · Shift corre · Espaço pula · E interage · V Y U I poderes.','setas andam · Shift corre · G ativa o voo de Pit · W/S sobem e descem · Espaço acelera até 4.000 km/h · E turbo · Q holograma · 1 troca o tipo · F1 ajuda.');
fs.writeFileSync(out,html);console.log(JSON.stringify({arquivo:out,recursos:Object.keys(assets).length,mb:+(fs.statSync(out).size/1048576).toFixed(1),guardas:n}));
