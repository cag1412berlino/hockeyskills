# Prüft die Malbilder auf Grün und Gelb und schreibt die Liste neu: Bilder mit viel Grün oder Gelb kommen
# nicht in assets/malbilder/liste.json – Grün stört auf dem blauen Feld, Gelb wird mit dem gelben Ball verwechselt.
# Die Dateien bleiben liegen. Aufruf: python3 tools/malbilder-gruen.py   (braucht Pillow)
import colorsys, glob, json, os

DIR = os.path.join(os.path.dirname(__file__), '..', 'assets', 'malbilder')
LIMIT = 0.10  # höchstens 10 % der Fläche grün und höchstens 10 % gelb


def shares(path):
    from PIL import Image
    im = Image.open(path).convert('RGB').resize((160, 90))
    px = im.load()
    g = yl = 0
    for y in range(90):
        for x in range(160):
            r, gg, b = px[x, y]
            h, s, v = colorsys.rgb_to_hsv(r / 255, gg / 255, b / 255)
            if 70 / 360 <= h <= 170 / 360 and s > 0.25 and v > 0.2:
                g += 1
            elif 42 / 360 <= h < 70 / 360 and s > 0.35 and v > 0.45:
                yl += 1
    return g / (160 * 90), yl / (160 * 90)


keep, out = [], []
for path in sorted(glob.glob(os.path.join(DIR, '*.webp')) + glob.glob(os.path.join(DIR, '*.jp*g')) + glob.glob(os.path.join(DIR, '*.png'))):
    name = os.path.basename(path)
    green, yellow = shares(path)
    ok = green <= LIMIT and yellow <= LIMIT
    (keep if ok else out).append(name)
    print(f"grün {green * 100:5.1f}%  gelb {yellow * 100:5.1f}%  {'ok  ' if ok else 'raus'} {name}")
with open(os.path.join(DIR, 'liste.json'), 'w') as f:
    f.write('[\n' + ',\n'.join(f' "{n}"' for n in keep) + '\n]\n')
print(f"{len(keep)} Bilder in der Liste, {len(out)} wegen Grün oder Gelb aussortiert")
