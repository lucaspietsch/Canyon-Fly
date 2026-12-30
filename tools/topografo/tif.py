"""Leitor mínimo de GeoTIFF em blocos (COG), sem dependências além do numpy: só o que o WorldCover e o Copernicus GLO-30 usam."""
import struct, zlib
import numpy as np

class Tif:
    TIPO = {1: "B", 2: "s", 3: "H", 4: "I", 11: "f", 12: "d", 16: "Q"}
    TAM = {1: 1, 2: 1, 3: 2, 4: 4, 11: 4, 12: 8, 16: 8}

    def __init__(self, arq):
        self.f = open(arq, "rb"); c = self.f.read(16); assert c[:2] == b"II", "só little-endian"
        big = struct.unpack("<H", c[2:4])[0] == 43; o = struct.unpack("<Q", c[8:16])[0] if big else struct.unpack("<I", c[4:8])[0]
        self.f.seek(o); n = struct.unpack("<Q", self.f.read(8))[0] if big else struct.unpack("<H", self.f.read(2))[0]
        T = 20 if big else 12; d = self.f.read(n * T); self.t = {}
        for k in range(n):
            e = d[k * T:k * T + T]; tag, tp = struct.unpack("<HH", e[:4]); q = struct.unpack("<Q" if big else "<I", e[4:12] if big else e[4:8])[0]; v = e[12:] if big else e[8:]
            if tp not in self.TIPO: continue
            b = q * self.TAM[tp]
            if b > len(v): self.f.seek(struct.unpack("<Q" if big else "<I", v)[0]); v = self.f.read(b)
            self.t[tag] = v[:b] if tp == 2 else struct.unpack("<%d%s" % (q, self.TIPO[tp]), v[:b])
        g = lambda k, p: self.t.get(k, (p,))[0]
        self.nx, self.nz, self.tw, self.th, self.bits, self.comp, self.pred, self.fmt = g(256, 0), g(257, 0), g(322, 0), g(323, 0), g(258, 8), g(259, 1), g(317, 1), g(339, 1)
        self.dlon, self.dlat = self.t[33550][:2]; i, j, _, lo, la = self.t[33922][:5]; self.lon0 = lo - i * self.dlon; self.lat0 = la + j * self.dlat     # canto noroeste do pixel (0, 0)

    def bloco(self, tx, ty):
        k = ty * -(-self.nx // self.tw) + tx; self.f.seek(self.t[324][k]); d = self.f.read(self.t[325][k])
        if not d: return np.zeros((self.th, self.tw))
        if self.comp in (8, 32946): d = zlib.decompress(d)
        elif self.comp != 1: raise ValueError("compressão %d" % self.comp)
        B = self.bits // 8; a = np.frombuffer(d, "u1").reshape(self.th, self.tw * B)
        if self.pred == 3:                                                                            # previsor de ponto flutuante: soma por byte e desembaralha
            a = np.cumsum(a, 1, dtype="u1").reshape(self.th, B, self.tw)[:, ::-1].transpose(0, 2, 1).copy(); return a.reshape(self.th, -1).view("<f4")
        t = {("1", 1): "u1", ("1", 2): "<u2", ("2", 2): "<i2", ("3", 4): "<f4"}[(str(self.fmt), B)]; a = a.reshape(self.th, -1).copy().view(t)
        return np.cumsum(a, 1, dtype=t) if self.pred == 2 else a

    def recorte(self, la1, la0, lo0, lo1):
        """devolve (matriz, lat do centro da 1ª linha, lon do centro da 1ª coluna); linha 0 = norte"""
        i0, i1 = max(0, int((lo0 - self.lon0) / self.dlon)), min(self.nx, int((lo1 - self.lon0) / self.dlon) + 1); j0, j1 = max(0, int((self.lat0 - la1) / self.dlat)), min(self.nz, int((self.lat0 - la0) / self.dlat) + 1)
        o = np.zeros((j1 - j0, i1 - i0))
        for ty in range(j0 // self.th, (j1 - 1) // self.th + 1):
            for tx in range(i0 // self.tw, (i1 - 1) // self.tw + 1):
                b = self.bloco(tx, ty); y0, x0 = ty * self.th, tx * self.tw; a, c, e, h = max(j0, y0), min(j1, y0 + self.th), max(i0, x0), min(i1, x0 + self.tw); o[a - j0:c - j0, e - i0:h - i0] = b[a - y0:c - y0, e - x0:h - x0]
        return o, self.lat0 - (j0 + .5) * self.dlat, self.lon0 + (i0 + .5) * self.dlon
