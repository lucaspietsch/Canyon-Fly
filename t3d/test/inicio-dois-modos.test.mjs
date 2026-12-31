import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const ler=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
test('JOGAR abre o modo missão e ESCOLHER PERSONAGEM abre a tela de sempre',()=>{
 const h=ler('index.html');assert.match(h,/btn\.onclick = \(\) => abreJogo\("missao"\)/);assert.match(h,/\$\("escolher-personagem"\)\.onclick = \(\) => abreJogo\("livre"\)/);
 assert.ok(h.indexOf('id="jogar"')<h.indexOf('id="escolher-personagem"')&&h.indexOf('id="escolher-personagem"')<h.indexOf('id="continuar"'));
 assert.ok(h.indexOf('dia1.modoMissao()')<h.indexOf('personagens.abreTela({ inicial: true })'));
});
test('CONTINUAR segue pelo caminho de sempre, sem apagar progresso',()=>{assert.match(ler('jogo/abertura.js'),/CANYONFLY_RETOMAR=true;\$\('escolher-personagem'\)\.click\(\)/);});
test('começar do zero com progresso salvo pede confirmação',()=>{const d=ler('t3d/src/mundo/dia1/dia1.js');assert.match(d,/if\(!certeza\)\{ certeza = true;/);assert.match(d,/Apaga o progresso das missões/);});
