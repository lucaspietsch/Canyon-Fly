import * as T from 'three';
import {loteNaRua,ruaMaisProxima} from '../../src/mundo/cidade/ruas.js';
import {criarEdificioReferencia} from '../../src/mundo/cidade/edificios-referencia.js';
import {lotesSobrepostos} from '../../src/mundo/cidade/paroquia.js';
window.arquiteturaQA={T,loteNaRua,lotesSobrepostos,ruaMaisProxima,criarEdificioReferencia};
