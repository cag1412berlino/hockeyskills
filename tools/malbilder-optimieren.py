# Bringt die Malbilder auf 1600 × 900 Pixel und speichert sie als WebP mit Qualität 70 (sieht auf dem
# Beamer gleich aus, spart aber Platz im Offline-Paket). Ein Bild wird nur ersetzt, wenn es dadurch
# mindestens 8 % kleiner wird – so verliert ein schon optimiertes Bild bei erneutem Aufruf nichts.
# Aufruf: python3 tools/malbilder-optimieren.py   (braucht Pillow). Danach tools/malbilder-gruen.py.
import glob, io, os
from PIL import Image

DIR = os.path.join(os.path.dirname(__file__), '..', 'assets', 'malbilder')
SIZE, QUALITY = (1600, 900), 70

before = after = 0
for path in sorted(glob.glob(os.path.join(DIR, '*.webp')) + glob.glob(os.path.join(DIR, '*.jp*g')) + glob.glob(os.path.join(DIR, '*.png'))):
    old = os.path.getsize(path)
    im = Image.open(path).convert('RGB')
    if im.size != SIZE:
        k = max(SIZE[0] / im.width, SIZE[1] / im.height)  # füllen, Ränder abschneiden, nichts verzerren
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        l, t = (im.width - SIZE[0]) // 2, (im.height - SIZE[1]) // 2
        im = im.crop((l, t, l + SIZE[0], t + SIZE[1]))
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=QUALITY, method=6)
    target = os.path.splitext(path)[0] + '.webp'
    if buf.tell() < old * 0.92 or target != path:
        with open(target, 'wb') as f:
            f.write(buf.getvalue())
        if target != path:
            os.remove(path)
        new = buf.tell()
    else:
        new = old
    before += old; after += new
print(f'{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB')
