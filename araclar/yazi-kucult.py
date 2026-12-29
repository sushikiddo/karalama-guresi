#!/usr/bin/env python3
"""Yazı dosyasını oyunun harflerine indirir: python3 araclar/yazi-kucult.py <tam.ttf> <cikti.ttf>

Harf numaraları değişmez, yalnız kullanılmayan harflerin çizimi ve biçim verisi boşaltılır.
Harf çiftlerinin aralık ayarı (GPOS) ve süslü biçimler (GSUB) atılır."""
import struct
import sys

HARFLER = {*range(0x20, 0x7F), *map(ord, 'ÇĞİÖŞÜçğıöşüÂÎÛâîûÉéÄäßÑñ\u00a0·×°«»–—‘’“”„…•−←→')}
ATILAN = {'GDEF', 'GPOS', 'GSUB', 'VVAR', 'vhea', 'vmtx'}

kaynak, cikti = sys.argv[1:3]
veri = open(kaynak, 'rb').read()
sayi = struct.unpack_from('>H', veri, 4)[0]
tablo = {}
for i in range(sayi):
    ad, _, yer, boy = struct.unpack_from('>4sIII', veri, 12 + 16 * i)
    if ad.decode() not in ATILAN:
        tablo[ad.decode()] = veri[yer:yer + boy]


def harf_numaralari(cmap):
    """Unicode -> harf numarası (biçim 4 ve 12)."""
    esler = {}
    for i in range(struct.unpack_from('>H', cmap, 2)[0]):
        o = struct.unpack_from('>I', cmap, 8 + 8 * i)[0]
        bicim = struct.unpack_from('>H', cmap, o)[0]
        if bicim == 4:
            n = struct.unpack_from('>H', cmap, o + 6)[0] // 2
            son, bas, fark, uzak = (o + 14, o + 16 + 2 * n, o + 16 + 4 * n, o + 16 + 6 * n)
            for k in range(n):
                s, b, f, u = (struct.unpack_from('>H', cmap, x + 2 * k)[0] for x in (son, bas, fark, uzak))
                for c in range(b, s + 1):
                    g = c if not u else struct.unpack_from('>H', cmap, uzak + 2 * k + u + 2 * (c - b))[0]
                    if c != 0xFFFF and (g or not u):
                        esler[c] = (g + f) & 0xFFFF
        elif bicim == 12:
            for k in range(struct.unpack_from('>I', cmap, o + 12)[0]):
                b, s, g = struct.unpack_from('>III', cmap, o + 16 + 12 * k)
                esler.update((c, g + c - b) for c in range(b, s + 1))
    return esler


adet = struct.unpack_from('>H', tablo['maxp'], 4)[0]
uzun = struct.unpack_from('>h', tablo['head'], 50)[0]
loca = [x if uzun else 2 * x for x in struct.unpack_from(f'>{adet + 1}{"I" if uzun else "H"}', tablo['loca'])]
glyf = [tablo['glyf'][loca[i]:loca[i + 1]] for i in range(adet)]

esler = {c: g for c, g in harf_numaralari(tablo['cmap']).items() if c in HARFLER and g}
eksik = [chr(c) for c in sorted(HARFLER) if c not in esler]
if eksik:
    print('Yazıda olmayan:', ' '.join(eksik))
tut, sira = {0}, [0, *esler.values()]
while sira:
    g = sira.pop()
    tut.add(g)
    if glyf[g] and struct.unpack_from('>h', glyf[g])[0] < 0:  # birleşik harf: parçaları da kalsın
        o, bayrak = 10, 0x20
        while bayrak & 0x20:
            bayrak, parca = struct.unpack_from('>HH', glyf[g], o)
            o += 4 + (4 if bayrak & 1 else 2) + (2 if bayrak & 8 else 4 if bayrak & 0x40 else 8 if bayrak & 0x80 else 0)
            if parca not in tut:
                sira.append(parca)


def birlestir(parcalar):
    yerler, govde = [0], b''
    for i, p in enumerate(parcalar):
        if i in tut:
            govde += p + b'\0' * (-len(p) % 4)
        yerler.append(len(govde))
    return struct.pack(f'>{adet + 1}I', *yerler), govde


tablo['loca'], tablo['glyf'] = birlestir(glyf)
tablo['head'] = tablo['head'][:8] + b'\0\0\0\0' + tablo['head'][12:50] + struct.pack('>h', 1) + tablo['head'][52:]

g = tablo['gvar']
bayrak, basla = struct.unpack_from('>HI', g, 14)
yer = [x if bayrak & 1 else 2 * x for x in struct.unpack_from(f'>{adet + 1}{"I" if bayrak & 1 else "H"}', g, 20)]
yerler, govde = birlestir([g[basla + yer[i]:basla + yer[i + 1]] for i in range(adet)])
eksen, ortak_sayi, ortak_yer = struct.unpack_from('>HHI', g, 4)
ortak = g[ortak_yer:ortak_yer + 2 * eksen * ortak_sayi]
yeni_ortak = 20 + len(yerler)
tablo['gvar'] = (g[:8] + struct.pack('>I', yeni_ortak) + g[12:14] + struct.pack('>HI', bayrak | 1, yeni_ortak + len(ortak))
                 + yerler + ortak + govde)

gruplar = b''.join(struct.pack('>III', c, c, n) for c, n in sorted(esler.items()))
tablo['cmap'] = (struct.pack('>HHHHI', 0, 1, 3, 10, 12)
                 + struct.pack('>HHIII', 12, 0, 16 + len(gruplar), 0, len(esler)) + gruplar)
tablo['post'] = struct.pack('>I', 0x30000) + tablo['post'][4:32]


def toplam(b):
    b += b'\0' * (-len(b) % 4)
    return sum(struct.unpack(f'>{len(b) // 4}I', b)) & 0xFFFFFFFF


n = len(tablo)
us = n.bit_length() - 1
bas = b'\0\1\0\0' + struct.pack('>HHHH', n, 16 << us, us, 16 * n - (16 << us))
dizin, govde, yer = b'', b'', 12 + 16 * n
for ad, t in sorted(tablo.items()):
    dizin += struct.pack('>4sIII', ad.encode(), toplam(t), yer + len(govde), len(t))
    govde += t + b'\0' * (-len(t) % 4)
dosya = bytearray(bas + dizin + govde)
head = next(struct.unpack_from('>I', dosya, 12 + 16 * i + 8)[0] for i in range(n) if dosya[12 + 16 * i:16 + 16 * i] == b'head')
struct.pack_into('>I', dosya, head + 8, (0xB1B0AFBA - toplam(bytes(dosya))) & 0xFFFFFFFF)
open(cikti, 'wb').write(dosya)
print(f'{len(veri)} -> {len(dosya)} bayt, {len(esler)} harf, {len(tut)} çizim')
