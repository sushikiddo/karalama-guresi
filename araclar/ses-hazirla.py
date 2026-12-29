#!/usr/bin/env python3
"""Ham kayıtlardan oyunun seslerini keser: python3 araclar/ses-hazirla.py <ham-klasör> (ffmpeg gerekir)

Ham klasör: vurus/hits, tokat/PCM, savur/swishes, alkis/alkis.ogg, muzik/muzik.mp3 (kaynaklar oyun/ses/KAYNAK.txt)."""
import array
import subprocess
import sys
from pathlib import Path

HZ = 44100
ham, cikti = Path(sys.argv[1]), Path(__file__).parent.parent / 'oyun/ses'
V, T, S = 'vurus/hits/hit{:02d}.mp3.flac', 'tokat/PCM/thwack-{:02d}.wav', 'savur/swishes/swish-{}.wav'
SECIM = {  # ad: (dosyalar, en uzun süre, hedef RMS)
    'hafif': ([V.format(n) for n in (15, 26, 27, 28, 29)], .45, .20),
    'agir': ([V.format(n) for n in (22, 7, 8, 36)], .8, .24),
    'blok': ([V.format(30), T.format(1), T.format(9)], .45, .18),
    'dusus': ([V.format(n) for n in (2, 35)], 1.1, .22),
    'savur': ([S.format(n) for n in (8, 2, 4, 3)], .3, .20),
}


def oku(yol, kanal=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(yol), '-ac', str(kanal), '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True)
    return array.array('f', r.stdout)


def yaz(ad, ornek, kanal=1, hiz='80k'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HZ), '-ac', str(kanal), '-i', '-', '-map_metadata', '-1',
                    '-b:a', hiz, str(cikti / f'{ad}.mp3')], input=ornek.tobytes(), check=True)


for ad, (dosyalar, sure, hedef) in SECIM.items():
    for no, dosya in enumerate(dosyalar, 1):
        x = oku(ham / dosya)
        tepe = max(map(abs, x))
        bas = 0
        if ad != 'savur':
            # Temas anı: öndeki hava sesi atılır, vuruş kareyle aynı anda duyulur.
            bas = next(i for i, v in enumerate(x) if abs(v) > tepe * .5)
            pencere = HZ // 500
            while bas > pencere and max(map(abs, x[bas - pencere:bas])) > tepe * .12:
                bas -= pencere
        x = x[bas:bas + int(sure * HZ)]
        ilk = x[:int(.15 * HZ)]
        rms = (sum(v * v for v in ilk) / len(ilk)) ** .5
        kat = min(hedef / rms, 1.4 / max(map(abs, x)))
        giris, sonus = int(.002 * HZ), min(len(x) // 2, int(.12 * HZ))
        for i in range(len(x)):
            v = x[i] * kat * min(1, i / giris) * min(1, (len(x) - i) / sonus)
            x[i] = v if abs(v) < .7 else (1 if v > 0 else -1) * (.7 + .28 * (1 - 1 / (1 + (abs(v) - .7) / .28)))  # yumuşak tepe
        yaz(f'{ad}{no}', x)
        print(f'{ad}{no}', dosya, f'temas {bas / HZ:.3f} sn, süre {len(x) / HZ:.2f} sn')

x = oku(ham / 'alkis/alkis.ogg')[:int(3.55 * HZ)]
for i in range(int(.6 * HZ)):
    x[len(x) - 1 - i] *= i / (.6 * HZ)
yaz('alkis1', x, hiz='64k')

# Müzik: 8-48. saniye arası döngü. Dosya = son 1 sn + döngü + ilk 1 sn; oyun 1. ve 41. saniyeler arasında döner, dikiş duyulmaz.
m = oku(ham / 'muzik/muzik.mp3', 2)
n0, n1, gec = 8 * HZ, 48 * HZ, int(.05 * HZ)
dongu = m[2 * n0:2 * n1]
for i in range(gec):
    u = i / gec
    for k in (0, 1):
        dongu[2 * i + k] = dongu[2 * i + k] * u + m[2 * (n1 + i) + k] * (1 - u)
yaz('muzik', dongu[-2 * HZ:] + dongu + dongu[:2 * HZ], 2, '96k')
