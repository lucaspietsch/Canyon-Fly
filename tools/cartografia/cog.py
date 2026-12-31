"""Leitor mínimo de GeoTIFF em nuvem (COG) por HTTP Range. Só numpy + biblioteca padrão.
Lê deflate com predictor 1, 2 ou 3, que é o que Copernicus DEM e Sentinel-2 (sentinel-cogs) usam."""
import struct, urllib.request, zlib
import numpy as np

TAM = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8}
FMT = {1: 'B', 3: 'H', 4: 'I', 11: 'f', 12: 'd', 16: 'Q'}


class Cog:
    def __init__(self, url, cabeca=65536):
        self.url, self.lidos = url, 0
        self.buf = self._faixa(0, cabeca)
        self.e = '<' if self.buf[:2] == b'II' else '>'
        assert struct.unpack(self.e + 'H', self.buf[2:4])[0] == 42, 'BigTIFF não suportado'
        self.niveis, pos = [], struct.unpack(self.e + 'I', self.buf[4:8])[0]
        while pos:
            n = struct.unpack(self.e + 'H', self._bytes(pos, 2))[0]
            ifd = self._bytes(pos + 2, n * 12 + 4)
            self.niveis.append(dict(self._tag(ifd[i * 12:i * 12 + 12]) for i in range(n)))
            pos = struct.unpack(self.e + 'I', ifd[-4:])[0]

    def _faixa(self, ini, n):
        r = urllib.request.Request(self.url, headers={'Range': f'bytes={ini}-{ini + n - 1}'})
        with urllib.request.urlopen(r, timeout=60) as f:
            assert f.status == 206, f'servidor ignorou o Range ({f.status})'
            d = f.read()
        self.lidos += len(d)
        return d

    def _bytes(self, pos, n):
        return self.buf[pos:pos + n] if pos + n <= len(self.buf) else self._faixa(pos, n)

    def _tag(self, b):
        t, tipo, n = struct.unpack(self.e + 'HHI', b[:8])
        tam = TAM.get(tipo, 1) * n
        d = b[8:8 + tam] if tam <= 4 else self._bytes(struct.unpack(self.e + 'I', b[8:])[0], tam)
        return t, (struct.unpack(f'{self.e}{n}{FMT[tipo]}', d) if tipo in FMT else d)

    def forma(self, nivel=0):
        t = self.niveis[nivel]
        return t[257][0], t[256][0]

    def janela(self, nivel, l0, c0, l1, c1):
        """Recorte [l0:l1, c0:c1] do nível pedido, baixando só os blocos que tocam nele."""
        t = self.niveis[nivel]
        tw, th, nb = t[322][0], t[323][0], t.get(277, (1,))[0]
        assert t[259][0] in (8, 32946), f'compressão {t[259][0]} não suportada'
        bits, sf, pred = t[258][0], t.get(339, (1,))[0], t.get(317, (1,))[0]
        dt = np.dtype(('f' if sf == 3 else 'i' if sf == 2 else 'u') + str(bits // 8))
        por_linha = -(-t[256][0] // tw)
        saida = np.zeros((l1 - l0, c1 - c0, nb), dt)
        for by in range(l0 // th, (l1 - 1) // th + 1):
            for bx in range(c0 // tw, (c1 - 1) // tw + 1):
                i = by * por_linha + bx
                if not t[325][i]:
                    continue
                d = zlib.decompress(self._bytes(t[324][i], t[325][i]))
                if pred == 3:
                    a = np.frombuffer(d, 'u1').reshape(th, -1).cumsum(1, dtype='u1')
                    a = a.reshape(th, bits // 8, tw * nb).transpose(0, 2, 1)
                    a = np.ascontiguousarray(a).view('>' + dt.str[1:]).reshape(th, tw, nb).astype(dt)
                else:
                    a = np.frombuffer(d, dt.newbyteorder(self.e)).reshape(th, tw, nb).astype(dt)
                    if pred == 2:
                        a = a.cumsum(1, dtype=dt)
                y, x = by * th, bx * tw
                ya, yb, xa, xb = max(y, l0), min(y + th, l1), max(x, c0), min(x + tw, c1)
                saida[ya - l0:yb - l0, xa - c0:xb - c0] = a[ya - y:yb - y, xa - x:xb - x]
        return saida
