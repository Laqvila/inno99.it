"""Genera le icone del sito (favicon) dal burst di Inno99, lo stesso disegnato in build.py.

Google mostra nei risultati di ricerca solo un'icona con un indirizzo vero (non un'immagine
incorporata nella pagina), quadrata e di lato multiplo di 48 px. Questo script scrive nella
radice del sito:

  favicon.ico            16, 32 e 48 px (lo cercano Google e i browser vecchi)
  favicon.svg            vettoriale, per le schede dei browser
  favicon-96x96.png      per Google
  apple-touch-icon.png   180 px, per iPhone e iPad (sfondo pieno)
  icon-192.png, icon-512.png  per Android, richiamate da site.webmanifest

Uso: python tools/favicon.py
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
NAVY = "#22252C"
COLORI = ["#F08020", "#D42A70", "#F0B400"]  # come COLORI_BURST in build.py

# Geometria del burst (viewBox -84..84), identica ai simboli rayL e rayS di build.py
RAY_L_POLY = [(0, -18), (5.5, -36), (2.4, -56), (0, -61), (-2.4, -56), (-5.5, -36)]
RAY_L_CERCHI = [(0, -68, 6), (-6.6, -61.5, 4.4), (6.6, -61.5, 4.4)]
RAY_S_CERCHI = [(0, -49, 6), (-6.4, -43, 4.6), (6.4, -43, 4.6)]
# rect x=-2 y=-42 w=4 h=24 rx=2: un rettangolo con le estremità tonde
RAY_S_RECT = [(-2, -40), (2, -40), (2, -20), (-2, -20)]
RAY_S_TONDI = [(0, -40, 2), (0, -20, 2)]


def ruota(x, y, gradi):
    r = math.radians(gradi)
    return x * math.cos(r) - y * math.sin(r), x * math.sin(r) + y * math.cos(r)


def disegna(lato, sfondo, scala_burst, ss=8):
    """Disegna l'icona a lato*ss e la riduce: bordi morbidi anche a 16 px.
    sfondo: None (trasparente), "cerchio" o "pieno"."""
    L = lato * ss
    img = Image.new("RGBA", (L, L), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if sfondo == "cerchio":
        d.ellipse([0, 0, L - 1, L - 1], fill=NAVY)
    elif sfondo == "pieno":
        d.rectangle([0, 0, L, L], fill=NAVY)
    k = L / 168 * scala_burst  # unità del viewBox -> pixel
    c = L / 2

    def P(x, y):
        return (c + x * k, c + y * k)

    def cerchio(x, y, r):
        d.ellipse([c + (x - r) * k, c + (y - r) * k, c + (x + r) * k, c + (y + r) * k], fill=col)

    for i in range(16):
        g = i * 22.5
        col = COLORI[i % 3]
        if i % 2 == 0:
            d.polygon([P(*ruota(x, y, g)) for x, y in RAY_L_POLY], fill=col)
            for x, y, r in RAY_L_CERCHI:
                cerchio(*ruota(x, y, g), r)
        else:
            d.polygon([P(*ruota(x, y, g)) for x, y in RAY_S_RECT], fill=col)
            for x, y, r in RAY_S_TONDI + RAY_S_CERCHI:
                cerchio(*ruota(x, y, g), r)
    col = COLORI[0]
    cerchio(0, 0, 12.5)
    return img.resize((lato, lato), Image.LANCZOS)


def svg():
    raggi = "".join(
        '<use href="#{}" fill="{}" transform="rotate({:g})"/>'.format(
            "l" if i % 2 == 0 else "s", COLORI[i % 3], i * 22.5)
        for i in range(16))
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-84 -84 168 168">'
        '<defs>'
        '<g id="l"><path d="M0,-18 L5.5,-36 L2.4,-56 L0,-61 L-2.4,-56 L-5.5,-36 Z"/>'
        '<circle cx="0" cy="-68" r="6"/><circle cx="-6.6" cy="-61.5" r="4.4"/><circle cx="6.6" cy="-61.5" r="4.4"/></g>'
        '<g id="s"><rect x="-2" y="-42" width="4" height="24" rx="2"/>'
        '<circle cx="0" cy="-49" r="6"/><circle cx="-6.4" cy="-43" r="4.6"/><circle cx="6.4" cy="-43" r="4.6"/></g>'
        '</defs>'
        f'<circle r="84" fill="{NAVY}"/>'
        f'<g transform="scale({SCALA_CERCHIO:g})">{raggi}<circle r="12.5" fill="{COLORI[0]}"/></g>'
        '</svg>\n')


# Nel cerchio blu il burst occupa quasi tutto il diametro; nelle icone a sfondo pieno
# (iPhone, Android) resta più margine, perché i sistemi arrotondano o ritagliano gli angoli.
SCALA_CERCHIO = 1.06
SCALA_PIENO = 0.82


def main():
    grandi = disegna(256, "cerchio", SCALA_CERCHIO)
    grandi.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    disegna(96, "cerchio", SCALA_CERCHIO).save(ROOT / "favicon-96x96.png", optimize=True)
    (ROOT / "favicon.svg").write_text(svg(), encoding="utf-8")
    for lato, nome in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        disegna(lato, "pieno", SCALA_PIENO).convert("RGB").save(ROOT / nome, optimize=True)
    print("Icone scritte in", ROOT)


if __name__ == "__main__":
    main()
