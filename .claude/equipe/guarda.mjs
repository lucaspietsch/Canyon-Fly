// Trava de pastas da equipe. Uso: como hook (lê o JSON da ferramenta) ou `guarda.mjs <agente> --lista` (caminhos na entrada, um por linha).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = fs.realpathSync(path.resolve(aqui, '../..'));
const { donos, emprestimos } = JSON.parse(fs.readFileSync(path.join(aqui, 'donos.json'), 'utf8'));
export function donoDe(rel) { let d = null, n = -1; for (const [ag, ps] of Object.entries(donos)) for (const p of ps) if (rel.startsWith(p) && p.length > n) { d = ag; n = p.length; } return d; }
const agente = process.argv[2], entrada = fs.readFileSync(0, 'utf8');
const lista = process.argv[3] === '--lista' ? entrada.split('\n').filter(Boolean) : [JSON.parse(entrada).tool_input?.file_path ?? ''];
let ruim = 0;
for (const f of lista) {
  const rel = path.relative(raiz, path.resolve(raiz, f)).split(path.sep).join('/'), dono = donoDe(rel);
  const fora = !rel || rel.startsWith('..'), pode = !fora && (dono === agente || (emprestimos[agente] ?? []).some((p) => rel.startsWith(p)));
  if (process.argv[3] === '--dono') console.log(dono, rel); else if (!pode) { ruim++; console.error(`Bloqueado: ${rel || f} ${fora ? 'está fora desta worktree' : 'é de ' + dono}. Peça ao Coordenador.`); }
}
process.exit(ruim ? 2 : 0);
