"""Piloto do Itaimbezinho (vértice ao km 0,8 e emenda até o km 1,3).
Troca o trecho da borda pelo KML completo do dono, calcula o eixo da fenda (meio entre as duas bordas) e leva o Rio do Boi
até o pé das Andorinhas. Sem isso o rio nascia no km 1: o DEM tem a fenda entupida e a drenagem começava depois dela.
USO: python3 tools/itaimbezinho_piloto.py   (sem internet; pode rodar de novo; tools/drenagem_itaimbezinho.py chama este arquivo no fim)"""
import json, math, os, re
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = RAIZ + '/t3d/src/mundo/dados/'
LA0, LO0 = -29.18, -50.085; KY = 6371008.8 * math.pi / 180; KX = KY * math.cos(math.radians(LA0))
m = lambda p: ((p[0] - LO0) * KX, (p[1] - LA0) * KY)
ll = lambda q: [round(LO0 + q[0] / KX, 7), round(LA0 + q[1] / KY, 7)]
dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
def kml(nome, n):
  t = open(RAIZ + '/docs/cidade/kml/' + nome, encoding='utf8').read()
  for c in re.findall(r'<coordinates>(.*?)</coordinates>', t, re.S):
    q = [tuple(map(float, k.split(',')[:2])) for k in c.split()]
    if len(q) == n: return q
  raise SystemExit('KML sem a linha de %d pontos: %s' % (n, nome))
def le(arq, nome):
  t = open(D + arq, encoding='utf8').read(); i = t.index('export const ' + nome); a = t.index('=', i) + 1; return json.JSONDecoder().raw_decode(t[a:].lstrip())[0]
def comprimento(P): return sum(dist(a, b) for a, b in zip(P, P[1:]))
def reamostra(P, passo):
  o = [P[0]]; falta = passo
  for a, b in zip(P, P[1:]):
    l = dist(a, b); s = 0
    while l - s >= falta: s += falta; o.append((a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l)); falta = passo
    falta -= l - s
  return o
def suaviza(P, n):
  for _ in range(n): P = [P[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(P, P[1:], P[2:])] + [P[-1]]
  return P

# ---------- borda: KML completo no piloto, emendado onde as duas linhas quase coincidem ----------
borda = kml('itaimbezinho-borda-completa.kml', 201); K = [m(p) for p in borda]
arq = 'bordas-itaimbezinho.js'; B = le(arq, 'BORDAS_ITAIMBEZINHO'); orig = [m(p) for b in B for p in b['coordenadas']]
if 'PILOTO_ITAIM' not in open(D + arq).read():
  idx = [(b, i) for b, L in enumerate(B) for i in range(len(L['coordenadas']))]
  perto = lambda faixa: min((dist(K[i], orig[j]), i, j) for i in faixa for j in range(len(orig)))
  e, o = perto(range(40, 44)), perto(range(73, 78)); print('emendas (m, ponto do KML, ponto do jogo):', e, o)
  assert idx[e[2]][0] == idx[o[2]][0] and e[2] < o[2]; b = idx[e[2]][0]; i0, i1 = idx[e[2]][1], idx[o[2]][1]
  L = B[b]['coordenadas']; antigo = comprimento([m(p) for p in L[i0:i1 + 1]]); novo = [list(p) for p in borda[e[1] + 1:o[1]]]
  B[b]['coordenadas'] = L[:i0 + 1] + novo + L[i1:]
  pil = {'borda': b, 'de': i0, 'ate': i0 + len(novo) + 1, 'comprimentoAntigoM': round(antigo, 1)}
else: pil = le(arq, 'PILOTO_ITAIM')
print(pil)
T = kml('itaimbezinho-trilhas-vertice-e-vo-marcal.kml', 101)
j = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
open(D + arq, 'w', encoding='utf8').write('''// Linhas abertas [longitude,latitude]; trecho repetido no KML (5) deduplicado. Do vértice ao km 1,3 vale o KML completo do dono (tools/itaimbezinho_piloto.py).
export const BORDAS_ITAIMBEZINHO=%s;
// Trecho trocado: índices na linha `borda` e o comprimento que ele tinha (mantém a rocha do resto do cânion no mesmo lugar).
export const PILOTO_ITAIM=%s;
// Trilhas do Vértice e do Vô Marçal (KML do dono, 1:1).
export const TRILHA_VERTICE=%s;
''' % (j(B), j(pil), j([list(p) for p in T])))

# ---------- eixo da fenda: ponto médio entre as bordas, do vértice ao km 4 ----------
sul, norte = K[:54][::-1], K[53:]                                      # as duas margens a partir do vértice (ponto 53)
def cruza(p, n, L):
  r = None
  for a, b in zip(L, L[1:]):
    dx, dy = b[0] - a[0], b[1] - a[1]; den = n[0] * dy - n[1] * dx
    if abs(den) < 1e-9: continue
    t = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / den; u = ((a[0] - p[0]) * n[1] - (a[1] - p[1]) * n[0]) / den
    if -1e-6 <= u <= 1 + 1e-6 and t > -40 and (r is None or t < r): r = t
  return r
# partida: eixo medido no DEM GLO-30 (diagnóstico da Fase 0), um ponto a cada 200 m
G = [(-29.15925,-50.07695),(-29.159498,-50.078988),(-29.160168,-50.080894),(-29.160928,-50.082759),(-29.161519,-50.084704),(-29.162337,-50.086534),(-29.163115,-50.088383),(-29.163246,-50.090433),(-29.163854,-50.092356),(-29.165085,-50.093842),(-29.166641,-50.094863),(-29.168319,-50.095603),(-29.170071,-50.095945),(-29.171835,-50.095561),(-29.173452,-50.094668),(-29.175075,-50.093782),(-29.176557,-50.092618),(-29.177637,-50.09099),(-29.178844,-50.089497),(-29.180455,-50.08859),(-29.181885,-50.087342)]
P = reamostra([K[53]] + [m((lo, la)) for la, lo in G[1:]], 20)
def meias(P):
  o = []
  for i, p in enumerate(P):
    a, b = P[max(0, i - 2)], P[min(len(P) - 1, i + 2)]; l = dist(a, b); n = (-(b[1] - a[1]) / l, (b[0] - a[0]) / l)      # n aponta para o sul (o eixo anda para oeste)
    s, k = cruza(p, n, sul), cruza(p, (-n[0], -n[1]), norte); o.append((n, s, k))
  return o
for v in range(12):
  Q = []
  for i, (p, (n, s, k)) in enumerate(zip(P, meias(P))):
    d = 0 if i == 0 or i * 20 > 1300 or s is None or k is None else max(-15, min(15, (s - k) / 2)) * .6
    Q.append((p[0] + n[0] * d, p[1] + n[1] * d))
  P = reamostra(suaviza(Q, 3), 20)
E = [ll(p) + [i * 20, round(max(6, min(90, ((s or 90) + (k or 90)) / 2)), 1)] for i, (p, (n, s, k)) in enumerate(zip(P, meias(P)))]
for i in range(4): E[i][3] = [8, 9, 11, 13][i]                              # a ponta da fenda: a transversal pega a borda de lado
print('largura (m) por km:', [(e[2], round(2 * e[3])) for e in E[:52:5]])

# ---------- água ----------
# arroio Perdizes: D8 do GLO-30 desce por x=431 até a borda norte
ARROIO = [(500,2443),(458,2437),(437,2412),(424,2385),(436,2356),(428,2330)]
seg = [(a, b) for a, b in zip(norte, norte[1:]) if min(a[0], b[0]) <= 431 <= max(a[0], b[0]) and a[1] > 2200][0]; a, b = seg; t = (431 - a[0]) / (b[0] - a[0])
lab = (431, a[1] + (b[1] - a[1]) * t); ARROIO += [(431, lab[1] + 12), lab]
print('Andorinhas na borda (m locais):', lab, ll(lab), 'km', min((dist(p, lab), i * 20) for i, p in enumerate(P)))
arq = 'drenagem-itaimbezinho.js'; R = le(arq, 'DRENAGEM_RIO'); Qd = le(arq, 'DRENAGEM_QUEDAS')
R = [r for r in R if min((dist(m(r), p), i) for i, p in enumerate(P))[1] * 20 > 1300 or r[0] > -50.08 and r[1] < -29.18]            # a drenagem do SRTM vale depois do km 1,3
i0 = min((dist(p, lab), i) for i, p in enumerate(P))[1]
cab = [e[:2] + [round(44 + e[2] * .0002, 2)] for e in E[i0:66:3]]
open(D + arq, 'w', encoding='utf8').write('''/* Drenagem do cânion calculada a partir do SRTM 30 m (tiles Terrarium/AWS Open Data) por tools/drenagem_itaimbezinho.py:
   depressões preenchidas (priority-flood), direção de escoamento D8 e acumulação de área. NÃO é levantamento hidrográfico.
   Do pé das Andorinhas ao km 1,3 o DEM tem a fenda entupida: vale o eixo entre as bordas do KML (tools/itaimbezinho_piloto.py).
   RIO: [lon, lat, área drenada em km²] do pé das Andorinhas até a saída a leste. QUEDAS: afluentes que despencam da borda. */
export const DRENAGEM_RIO = %s;
export const DRENAGEM_QUEDAS = %s;
/* EIXO da fenda desde o vértice: [lon, lat, metros, meia largura em m] · ARROIO Perdizes até a borda (D8 do Copernicus GLO-30) */
export const EIXO_ITAIM = %s;
export const ARROIO_PERDIZES = %s;
''' % (j(cab + R), j(Qd), j(E), j([ll(p) for p in ARROIO])))
print(len(cab), '+', len(R), 'pontos de rio;', len(E), 'de eixo')
