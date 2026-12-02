#!/usr/bin/env python3
"""Génère tout le pixel art original du jeu ENGAGEMENT DES ÉLÈVES.

Rendu logique 640×360, palette 16 bits chaleureuse, sprites 32×48 (24 poses),
portraits 64×64, sept décors détaillés, écran de titre et icônes PWA.
Aucune ressource tierce n'est redistribuée. Python + Pillow uniquement.
"""
from __future__ import annotations

import json
import math
import os
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets"
W, H = 640, 360
FW, FH = 32, 48

C = {
    "ink": (38, 30, 42), "ink2": (61, 47, 60),
    "wall": (232, 216, 184), "wall_hi": (248, 236, 210), "wall_lo": (205, 185, 153),
    "wood": (168, 111, 71), "wood_hi": (202, 145, 98), "wood_lo": (120, 75, 48),
    "floor": (186, 138, 94), "floor_lo": (151, 106, 68),
    "bordeaux": (124, 43, 60), "bordeaux_hi": (168, 68, 85), "bordeaux_lo": (82, 28, 42),
    "cream": (243, 230, 200), "cream_lo": (216, 199, 166),
    "teal": (63, 125, 120), "teal_hi": (101, 179, 165), "teal_lo": (42, 86, 84),
    "green": (63, 122, 74), "green_hi": (111, 174, 99), "green_lo": (40, 82, 50),
    "sky": (143, 196, 217), "sky_hi": (196, 226, 235), "gold": (233, 189, 109),
    "paper": (247, 241, 224), "red": (181, 71, 71), "blue": (78, 108, 156),
    "violet": (128, 96, 150), "rose": (197, 126, 143), "shadow": (70, 48, 48),
}

# Polices minuscules 3×5, uniquement pour les titres courts affichés dans le décor.
GLYPH = {
    "A": ["010", "101", "111", "101", "101"], "B": ["110", "101", "110", "101", "110"],
    "C": ["011", "100", "100", "100", "011"], "D": ["110", "101", "101", "101", "110"],
    "E": ["111", "100", "110", "100", "111"], "F": ["111", "100", "110", "100", "100"],
    "G": ["011", "100", "101", "101", "011"], "H": ["101", "101", "111", "101", "101"],
    "I": ["111", "010", "010", "010", "111"], "J": ["001", "001", "001", "101", "010"],
    "K": ["101", "101", "110", "101", "101"], "L": ["100", "100", "100", "100", "111"],
    "M": ["101", "111", "111", "101", "101"], "N": ["101", "111", "111", "111", "101"],
    "O": ["010", "101", "101", "101", "010"], "P": ["110", "101", "110", "100", "100"],
    "Q": ["010", "101", "101", "111", "011"], "R": ["110", "101", "110", "101", "101"],
    "S": ["011", "100", "010", "001", "110"], "T": ["111", "010", "010", "010", "010"],
    "U": ["101", "101", "101", "101", "111"], "V": ["101", "101", "101", "101", "010"],
    "W": ["101", "101", "111", "111", "101"], "X": ["101", "101", "010", "101", "101"],
    "Y": ["101", "101", "010", "010", "010"], "Z": ["111", "001", "010", "100", "111"],
    "0": ["111", "101", "101", "101", "111"], "1": ["010", "110", "010", "010", "111"],
    "2": ["110", "001", "010", "100", "111"], "3": ["110", "001", "010", "001", "110"],
    "4": ["101", "101", "111", "001", "001"], "5": ["111", "100", "110", "001", "110"],
    "6": ["011", "100", "110", "101", "010"], "7": ["111", "001", "010", "010", "010"],
    "8": ["010", "101", "010", "101", "010"], "9": ["010", "101", "011", "001", "110"],
    "-": ["000", "000", "111", "000", "000"], ".": ["000", "000", "000", "000", "010"],
    "?": ["110", "001", "010", "000", "010"], "!": ["010", "010", "010", "000", "010"],
    "+": ["000", "010", "111", "010", "000"], " ": ["000", "000", "000", "000", "000"],
}


def px(draw: ImageDraw.ImageDraw, x: int, y: int, *args) -> None:
    """Accepte px(d,x,y,couleur,w,h) et px(d,x,y,w,h,couleur)."""
    if isinstance(args[0], tuple):
        color, w, h = args[0], args[1] if len(args) > 1 else 1, args[2] if len(args) > 2 else 1
    else:
        w, h, color = args[0], args[1], args[2] if len(args) > 2 else C["ink"]
    draw.rectangle([int(x), int(y), int(x) + int(w) - 1, int(y) + int(h) - 1], fill=color)


def word(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, color, scale: int = 1) -> None:
    for char in text.upper():
        glyph = GLYPH.get(char, GLYPH[" "])
        for row, bits in enumerate(glyph):
            for col, bit in enumerate(bits):
                if bit == "1":
                    px(draw, x + col * scale, y + row * scale, color, scale, scale)
        x += 4 * scale


def dither(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, a, b, step: int = 4) -> None:
    for j in range(h):
        for i in range(w):
            c = a if ((i // step + j // step) % 2 == 0) else b
            px(draw, x + i, y + j, c)


def outlined(draw: ImageDraw.ImageDraw, box, fill, outline=C["ink"], width=1) -> None:
    draw.rectangle(box, fill=fill, outline=outline, width=width)


def new() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (W, H), C["wall"])
    return img, ImageDraw.Draw(img)


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def wall_floor(draw: ImageDraw.ImageDraw, floor_y: int = 232, wall=None) -> None:
    base = wall or C["wall"]
    dither(draw, 0, 0, W, floor_y, base, C["wall_hi"], 8)
    px(draw, 0, floor_y - 26, C["wood_lo"], W, 4)
    px(draw, 0, floor_y - 22, C["wood"], W, 22)
    px(draw, 0, floor_y - 22, C["wood_hi"], W, 2)
    for x in range(0, W, 64):
        px(draw, x, floor_y - 20, C["wood_lo"], 1, 20)
    dither(draw, 0, floor_y, W, H - floor_y, C["floor"], C["floor_lo"], 6)
    for y in range(floor_y + 8, H, 26):
        px(draw, 0, y, C["floor_lo"], W, 1)
    for x in range(-40, W + 40, 84):
        draw.line([(x, H), (x + 34, floor_y)], fill=C["floor_lo"], width=1)


def ceiling(draw: ImageDraw.ImageDraw) -> None:
    px(draw, 0, 0, W, 12, C["wall_lo"])
    px(draw, 0, 10, W, 3, C["wood_lo"])
    for x in (110, 320, 530):
        px(draw, x - 18, 12, 36, 3, C["ink2"])
        px(draw, x - 12, 15, 24, 6, C["gold"])
        px(draw, x - 16, 21, 32, 2, C["ink"])
        for dx in range(-13, 14, 5):
            px(draw, x + dx, 23, C["gold"], 1, 7)


def window(draw: ImageDraw.ImageDraw, x: int, y: int, w: int = 108, h: int = 104) -> None:
    outlined(draw, [x - 3, y - 3, x + w + 3, y + h + 3], C["cream_lo"], C["ink"], 2)
    dither(draw, x, y, w, h, C["sky"], C["sky_hi"], 7)
    px(draw, x, y + 62, w, h - 62, C["green_lo"])
    for i in range(0, w, 9):
        px(draw, x + i, y + 62 + (i % 3) * 3, 5, 8, C["green"] if i % 2 else C["green_hi"])
    px(draw, x + w // 2 - 2, y, 4, h, C["cream"])
    px(draw, x, y + h // 2 - 2, w, 4, C["cream"])
    px(draw, x, y, w, 2, C["ink2"])
    # rideaux
    for side in (0, 1):
        cx = x - 6 if side == 0 else x + w + 2
        for j in range(h + 12):
            wobble = int(2 * math.sin(j / 6))
            px(draw, cx + wobble, y - 6 + j, 7, 1, C["bordeaux"] if side == 0 else C["teal"])
    px(draw, x + w // 2 - 24, y - 8, 48, 3, C["wood_lo"])


def poster(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, label: str, accent) -> None:
    outlined(draw, [x, y, x + w, y + h], C["paper"], C["ink"], 2)
    px(draw, x + 3, y + 3, w - 6, 3, accent)
    word(draw, x + 5, y + 10, label, C["ink"], 1)
    for i in range(3):
        px(draw, x + 5, y + 22 + i * 8, w - 22, 2, C["wall_lo"])
        px(draw, x + w - 16, y + 22 + i * 8, 10, 2, accent)
    px(draw, x + 5, y + h - 6, w - 10, 2, C["ink2"])


def bookshelf(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    outlined(draw, [x, y, x + w, y + h], C["wood_lo"], C["ink"], 2)
    px(draw, x + 2, y + 2, w - 4, h - 4, C["wood"])
    colors = [C["bordeaux"], C["teal"], C["gold"], C["blue"], C["green"], C["violet"]]
    for shelf in range(4):
        sy = y + 4 + shelf * (h - 8) // 4
        px(draw, x + 2, sy + (h - 8) // 4 - 3, w - 4, 3, C["wood_lo"])
        bx = x + 5
        rnd = random.Random(x * 31 + shelf * 7 + y)
        while bx < x + w - 8:
            bw = rnd.choice([3, 4, 5, 6])
            bh = rnd.randint(15, 22)
            col = rnd.choice(colors)
            outlined(draw, [bx, sy + 1, bx + bw, sy + bh], col, C["ink"], 1)
            px(draw, bx + 1, sy + 3, bw - 2, 1, C["cream"])
            bx += bw + 1


def plant(draw: ImageDraw.ImageDraw, x: int, y: int, scale: int = 1) -> None:
    px(draw, x - 8 * scale, y - 12 * scale, 16 * scale, 12 * scale, C["wood"])
    px(draw, x - 9 * scale, y - 14 * scale, 18 * scale, 3 * scale, C["wood_hi"])
    px(draw, x - 7 * scale, y - 11 * scale, 14 * scale, 2 * scale, C["wood_lo"])
    for dx, dy in [(0, -30), (-9, -24), (8, -25), (-5, -38), (6, -37), (0, -44)]:
        px(draw, x + dx * scale - 2 * scale, y + dy * scale, 5 * scale, 9 * scale, C["green"], 0)
        px(draw, x + dx * scale, y + dy * scale, 2 * scale, 6 * scale, C["green_hi"])
    px(draw, x - 2 * scale, y - 40 * scale, 4 * scale, 28 * scale, C["green_lo"])


def table_chair(draw: ImageDraw.ImageDraw, x: int, y: int, accent=C["teal"], worktop=False) -> None:
    """Table centrée sur x, chaise centrée derrière (au-dessus). Aucun flottement."""
    # chaise (dossier puis assise, pieds au sol)
    outlined(draw, [x - 11, y - 40, x + 11, y - 22], C["wood_lo"], C["ink"], 1)
    px(draw, x - 9, y - 38, 18, 12, C["wood"])
    px(draw, x - 9, y - 38, 18, 2, C["wood_hi"])
    px(draw, x - 13, y - 22, 26, 6, C["wood_hi"])
    px(draw, x - 12, y - 16, 3, 18, C["wood_lo"])
    px(draw, x + 9, y - 16, 3, 18, C["wood_lo"])
    # table
    top = C["wood_hi"] if not worktop else C["teal_lo"]
    outlined(draw, [x - 34, y - 8, x + 34, y + 8], top, C["ink"], 2)
    px(draw, x - 32, y - 6, 64, 2, C["cream"] if worktop else C["wood"])
    px(draw, x - 32, y + 5, 64, 2, C["wood_lo"])
    px(draw, x - 30, y + 8, 4, 26, C["wood_lo"])
    px(draw, x + 26, y + 8, 4, 26, C["wood_lo"])
    px(draw, x - 30, y + 32, 60, 2, C["shadow"])
    # objets posés (pas de flottement : toujours sur le plateau)
    px(draw, x - 24, y - 5, 12, 5, C["paper"])
    px(draw, x - 23, y - 4, 10, 1, C["ink2"])
    px(draw, x + 12, y - 6, 8, 6, accent)
    px(draw, x + 13, y - 5, 6, 1, C["cream"])
    px(draw, x + 2, y - 4, 6, 3, C["bordeaux"])


def board(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, title: str) -> None:
    outlined(draw, [x - 4, y - 4, x + w + 4, y + h + 4], C["wood_lo"], C["ink"], 2)
    px(draw, x, y, w, h, C["teal_lo"])
    dither(draw, x + 1, y + 1, w - 2, h - 2, C["teal_lo"], C["teal"], 9)
    word(draw, x + 8, y + 8, title, C["cream"], 2)
    px(draw, x + 8, y + 28, w - 16, 2, C["cream_lo"])
    for i in range(3):
        px(draw, x + 10, y + 38 + i * 12, 60 + i * 14, 2, C["teal_hi"])
    px(draw, x + w - 70, y + 34, 40, 30, C["ink2"])
    px(draw, x + w - 66, y + 38, 32, 22, C["paper"])
    px(draw, x + w - 62, y + 42, 24, 2, C["bordeaux"])
    px(draw, x + w - 62, y + 48, 18, 2, C["ink2"])


def lamp(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    px(draw, x - 2, y - 26, 4, 26, C["ink2"])
    px(draw, x - 14, y - 34, 28, 8, C["gold"])
    px(draw, x - 12, y - 32, 24, 2, C["cream"])
    px(draw, x - 10, y - 26, 20, 2, C["wall_lo"])


def visual_timer(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    """Minuteur visuel à trois plages, posé près du tableau des étapes."""
    px(draw, x, y, 22, 30, C["ink2"])
    px(draw, x + 2, y + 2, 18, 26, C["cream"])
    px(draw, x + 4, y + 4, 14, 6, C["green"])
    px(draw, x + 4, y + 11, 14, 6, C["gold"])
    px(draw, x + 4, y + 18, 14, 6, C["red"])
    px(draw, x + 9, y + 26, 4, 2, C["ink"])


def emotions_poster(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    """Affiche de repérage des émotions, avec thermomètre et visage neutre."""
    outlined(draw, [x, y, x + w, y + h], C["paper"], C["ink"], 2)
    px(draw, x + 3, y + 3, w - 6, 3, C["rose"])
    word(draw, x + 6, y + 10, "EMOTIONS", C["ink"], 1)
    px(draw, x + 8, y + 20, 3, h - 25, C["ink2"])
    for i, col in enumerate((C["red"], C["rose"], C["gold"], C["green"])):
        px(draw, x + 6, y + h - 8 - i * 7, 7, 6, col)
    px(draw, x + 22, y + 22, 24, 18, C["cream_lo"])
    px(draw, x + 28, y + 27, 2, 2, C["ink"])
    px(draw, x + 38, y + 27, 2, 2, C["ink"])
    px(draw, x + 29, y + 34, 10, 1, C["ink"])
    px(draw, x + 50, y + 22, 8, 18, C["teal_lo"])
    for i in range(3):
        px(draw, x + 52, y + 25 + i * 5, 4, 2, C["cream"])


def adaptation_cabinet(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    """Armoire basse : bacs de matériel, casques et supports à disposition."""
    outlined(draw, [x, y, x + w, y + h], C["wood_lo"], C["ink"], 2)
    px(draw, x + 2, y + 2, w - 4, h - 4, C["wood"])
    px(draw, x + 2, y + 2, w - 4, 2, C["wood_hi"])
    for shelf in range(2):
        sy = y + 6 + shelf * 24
        px(draw, x + 4, sy + 16, w - 8, 2, C["wood_lo"])
        for i, col in enumerate((C["teal"], C["bordeaux"], C["gold"])):
            bx = x + 6 + i * 13
            px(draw, bx, sy + 7, 10, 9, col)
            px(draw, bx + 1, sy + 8, 8, 2, C["cream_lo"])
        if shelf == 0:
            # casque antibruit suspendu à droite
            px(draw, x + w - 22, sy - 1, 2, 9, C["ink2"])
            px(draw, x + w - 28, sy + 6, 14, 3, C["ink2"])
            px(draw, x + w - 26, sy + 9, 4, 7, C["teal_lo"])
            px(draw, x + w - 16, sy + 9, 4, 7, C["teal_lo"])
        else:
            # supports et fiches empilés
            px(draw, x + w - 28, sy + 8, 18, 3, C["cream"])
            px(draw, x + w - 26, sy + 11, 14, 2, C["teal_lo"])
            px(draw, x + w - 24, sy + 13, 10, 2, C["gold"])


def ulis_definition_plaque(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    """Plaque murale : l'ULIS comme appui, avec la classe de référence en point de départ."""
    outlined(draw, [x, y, x + w, y + h], C["paper"], C["ink"], 2)
    px(draw, x + 3, y + 3, w - 6, 3, C["teal"])
    word(draw, x + 6, y + 9, "ULIS", C["bordeaux"], 1)
    word(draw, x + 6, y + 18, "APPUI", C["teal"], 1)
    # pictogramme : classe de référence, flèche, petit groupe de travail
    px(draw, x + 6, y + 29, 16, 12, C["cream_lo"])
    px(draw, x + 6, y + 29, 16, 2, C["bordeaux"])
    for i in range(3):
        px(draw, x + 9 + i * 4, y + 34, 3, 4, C["teal"])
    draw.line([(x + 25, y + 35), (x + 34, y + 35)], fill=C["ink"], width=2)
    draw.polygon([(x + 36, y + 35), (x + 31, y + 31), (x + 31, y + 39)], fill=C["ink"])
    outlined(draw, [x + 39, y + 29, x + 59, y + 41], C["teal_lo"], C["ink"], 1)
    for i in range(3):
        px(draw, x + 42 + i * 5, y + 32, 3, 3, C["cream"])
    px(draw, x + 6, y + 46, w - 12, 2, C["ink2"])


def regroupement_rug(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    """Tapis de coin regroupement, avec coussins et franges."""
    outlined(draw, [x, y, x + w, y + h], C["teal_lo"], C["ink"], 2)
    dither(draw, x + 3, y + 3, w - 6, h - 6, C["teal"], C["teal_hi"], 6)
    px(draw, x + 3, y + 3, w - 6, 2, C["teal_hi"])
    for fx in range(x + 6, x + w - 4, 9):
        px(draw, fx, y - 4, 4, 3, C["cream_lo"])
        px(draw, fx, y + h + 2, 4, 3, C["cream_lo"])
    for cx, col in ((x + 34, C["bordeaux"]), (x + 86, C["gold"]), (x + 154, C["teal"]), (x + 206, C["rose"])):
        outlined(draw, [cx - 12, y + 10, cx + 12, y + 30], col, C["ink"], 1)
        px(draw, cx - 10, y + 12, 20, 3, C["cream_lo"])
        px(draw, cx - 10, y + 26, 20, 2, C["ink2"])
        px(draw, cx - 2, y + 17, 4, 7, col)


def build_room(name: str, seed: int) -> Image.Image:
    random.seed(seed)
    img, d = new()
    wall_floor(d)
    ceiling(d)
    if name == "classe":
        board(d, 206, 40, 228, 92, "APPRENDRE")
        window(d, 34, 42, 104, 104)
        window(d, 502, 42, 104, 104)
        poster(d, 156, 148, 74, 58, "LIRE", C["bordeaux"])
        poster(d, 410, 148, 74, 58, "ESSAI", C["teal"])
        bookshelf(d, 8, 152, 34, 78)
        plant(d, 612, 276)
        for row, y in enumerate((150, 206, 262, 318)):
            for col, x in enumerate((92, 224, 356, 488)):
                table_chair(d, x, y, [C["teal"], C["bordeaux"], C["gold"], C["green"]][col])
        lamp(d, 320, 34)
    elif name == "ulis":
        board(d, 214, 38, 212, 84, "ETAPES")
        # étapes numérotées sur le tableau
        for i, col in enumerate((C["teal_hi"], C["gold"], C["green_hi"], C["rose"])):
            px(d, 224 + i * 30, 108, 12, 12, col)
            word(d, 227 + i * 30, 111, str(i + 1), C["cream"], 1)
        visual_timer(d, 432, 46)
        window(d, 40, 42, 92, 96)
        emotions_poster(d, 144, 82, 64, 52)
        poster(d, 150, 146, 70, 54, "CALM", C["teal"])
        ulis_definition_plaque(d, 420, 146, 70, 54)
        bookshelf(d, 8, 146, 42, 86)
        bookshelf(d, 590, 146, 42, 86)
        adaptation_cabinet(d, 494, 84, 92, 58)
        plant(d, 620, 280)
        # emploi du temps visuel : semaine et pictogrammes
        outlined(d, [462, 40, 534, 78], C["paper"], C["ink"], 2)
        px(d, 464, 42, 70, 7, C["bordeaux"])
        word(d, 466, 43, "SEMAINE", C["cream"], 1)
        for row in range(2):
            for col in range(5):
                px(d, 466 + col * 13, 52 + row * 9, 10, 7,
                   (C["teal"], C["gold"], C["green"], C["blue"], C["rose"])[(row + col) % 5])
        px(d, 466, 70, 64, 2, C["teal"])
        px(d, 468, 73, 12, 2, C["gold"])
        for y in (176, 272):
            for x in (112, 256, 400, 544):
                table_chair(d, x, y, C["teal"], worktop=True)
                if x == 112 and y == 176:
                    px(d, x - 32, y - 5, 8, 4, C["gold"])
                    px(d, x - 31, y - 4, 6, 1, C["ink2"])
                elif x == 400 and y == 176:
                    px(d, x + 22, y - 7, 10, 8, C["ink2"])
                    px(d, x + 24, y - 5, 6, 5, C["sky"])
                elif x == 256 and y == 272:
                    d.polygon([(x - 11, y - 1), (x - 1, y - 1), (x - 3, y - 7), (x - 10, y - 7)],
                              fill=C["cream"], outline=C["ink"])
                elif x == 544 and y == 272:
                    px(d, x + 26, y - 8, 2, 6, C["ink2"])
                    px(d, x + 21, y - 3, 12, 3, C["ink2"])
                    px(d, x + 23, y, 3, 4, C["teal_lo"])
                    px(d, x + 29, y, 3, 4, C["teal_lo"])
        regroupement_rug(d, 200, 314, 240, 40)
    elif name == "techno":
        board(d, 208, 38, 224, 84, "PROJET")
        window(d, 36, 42, 96, 96)
        bookshelf(d, 8, 146, 36, 88)
        bookshelf(d, 596, 146, 36, 88)
        poster(d, 146, 146, 66, 52, "ROBOT", C["gold"])
        poster(d, 428, 146, 66, 52, "TEST", C["teal"])
        for y in (182, 278):
            for x in (128, 320, 512):
                table_chair(d, x, y, C["gold"], worktop=True)
                px(d, x - 18, y - 7, 12, 5, C["ink2"])
                px(d, x - 16, y - 5, 8, 2, C["teal_hi"])
                px(d, x + 14, y - 9, 8, 7, C["red"])
        plant(d, 46, 286)
    elif name == "professeurs":
        board(d, 226, 36, 190, 84, "SUIVI")
        window(d, 48, 42, 100, 96)
        window(d, 492, 42, 100, 96)
        bookshelf(d, 8, 148, 44, 84)
        bookshelf(d, 588, 148, 44, 84)
        for x in (216, 424):
            table_chair(d, x, 214, C["bordeaux"])
        px(d, 292, 150, 56, 42, C["ink2"])
        px(d, 296, 154, 48, 34, C["paper"])
        for i in range(4):
            px(d, 300, 158 + i * 7, 40, 2, C["teal"] if i % 2 else C["bordeaux"])
        plant(d, 610, 282)
        lamp(d, 320, 32)
    elif name == "regulation":
        dither(d, 0, 0, W, 232, (238, 226, 204), C["wall_hi"], 10)
        window(d, 92, 40, 120, 104)
        window(d, 428, 40, 120, 104)
        poster(d, 258, 146, 64, 52, "SOUFFLE", C["teal"])
        plant(d, 34, 276, 2)
        plant(d, 606, 276, 2)
        for x, y in ((180, 218), (320, 218), (460, 218)):
            outlined(d, [x - 30, y - 14, x + 30, y + 22], C["teal_lo"], C["ink"], 2)
            px(d, x - 26, y - 10, 52, 30, C["teal"])
            px(d, x - 26, y + 14, 52, 6, C["teal_lo"])
            px(d, x - 24, y - 8, 48, 4, C["teal_hi"])
            px(d, x - 28, y + 22, 4, 12, C["wood_lo"])
            px(d, x + 24, y + 22, 4, 12, C["wood_lo"])
        lamp(d, 320, 30)
    elif name == "neuro":
        board(d, 214, 38, 212, 88, "CERVEAU")
        window(d, 34, 42, 92, 96)
        window(d, 514, 42, 92, 96)
        # schéma de circuits simplifié, décoratif
        px(d, 240, 148, 160, 62, C["ink2"])
        px(d, 244, 152, 152, 54, C["paper"])
        for i in range(5):
            x0 = 256 + i * 28
            px(d, x0, 174 + (i % 2) * 12, 12, 12, [C["bordeaux"], C["teal"], C["gold"], C["blue"], C["green"]][i])
            if i:
                d.line([(x0 - 16, 180), (x0, 180)], fill=C["ink"], width=2)
        for x in (168, 472):
            table_chair(d, x, 262, C["violet"], worktop=True)
            px(d, x - 14, 244, 28, 6, C["ink2"])
            px(d, x - 12, 246, 24, 3, C["teal_hi"])
        plant(d, 610, 288)
    elif name == "bibliotheque":
        for x in (18, 122, 398, 502):
            bookshelf(d, x, 34, 100, 172)
        window(d, 248, 40, 144, 86)
        for x in (232, 408):
            table_chair(d, x, 258, C["gold"])
        for i, x in enumerate((64, 176, 464, 576)):
            lamp(d, x, 214)
        poster(d, 268, 138, 104, 50, "SCIENCE", C["bordeaux"])
        plant(d, 320, 314)
    else:
        raise ValueError(name)
    # ombre douce au pied du mur pour ancrer les meubles
    px(d, 0, 229, W, 3, (120, 86, 62))
    return img


def sprite_sheet(teacher: bool, index: int, colors: tuple) -> Image.Image:
    """24 poses 32×48, entièrement en blocs entiers : 8 bits détaillé et net."""
    skin, hair, top, bottom, accent = colors
    jacket = C["bordeaux"] if teacher else top
    jacket_hi = C["bordeaux_hi"] if teacher else tuple(min(255, c + 28) for c in top)
    jacket_lo = C["bordeaux_lo"] if teacher else tuple(max(0, c - 26) for c in top)
    shirt = C["cream"] if teacher else accent
    skin_hi = tuple(min(255, c + 20) for c in skin)
    skin_lo = tuple(max(0, c - 24) for c in skin)
    hair_hi = tuple(min(255, c + 26) for c in hair)
    hair_lo = tuple(max(0, c - 30) for c in hair)
    bottom_hi = tuple(min(255, c + 18) for c in bottom)
    style = index % 4
    img = Image.new("RGBA", (FW * 12, FH * 2), (0, 0, 0, 0))
    for frame in range(24):
        ox, oy = (frame % 12) * FW, (frame // 12) * FH
        d = ImageDraw.Draw(img)
        sitting = frame >= 18
        lean = [0, -1, 0, 0, 1, 0, -1, 0, 1, 0, -1, 0][frame % 12]
        # ombre portée, toujours dans la frame
        px(d, ox + 9, oy + 45, 14, 2, (58, 40, 42, 110))
        px(d, ox + 11, oy + 47, 10, 1, (44, 30, 34, 90))
        # jambes debout ou assises : les hanches restent à y 42-44
        if not sitting:
            px(d, ox + 12, oy + 34, 4, 11, bottom)
            px(d, ox + 18, oy + 34, 4, 11, bottom)
            px(d, ox + 12, oy + 34, 2, 11, bottom_hi)
            px(d, ox + 18, oy + 34, 2, 11, bottom_hi)
            px(d, ox + 11, oy + 44, 6, 2, C["ink"])
            px(d, ox + 17, oy + 44, 6, 2, C["ink"])
            px(d, ox + 12, oy + 44, 2, 1, C["cream_lo"])
            px(d, ox + 18, oy + 44, 2, 1, C["cream_lo"])
        else:
            px(d, ox + 11, oy + 36, 5, 7, bottom)
            px(d, ox + 18, oy + 36, 5, 7, bottom)
            px(d, ox + 11, oy + 36, 2, 7, bottom_hi)
            px(d, ox + 18, oy + 36, 2, 7, bottom_hi)
            px(d, ox + 10, oy + 42, 14, 2, C["ink"])
        # torse : col, manches contrastées, ceinture et ombre latérale
        px(d, ox + 10 + lean, oy + 20, 13, 17, jacket)
        px(d, ox + 10 + lean, oy + 20, 3, 17, jacket_hi)
        px(d, ox + 21 + lean, oy + 20, 2, 17, jacket_lo)
        px(d, ox + 14 + lean, oy + 20, 5, 2, shirt)
        px(d, ox + 15 + lean, oy + 22, 3, 11, shirt)
        px(d, ox + 16 + lean, oy + 30, 2, 2, C["gold"] if teacher else accent)
        px(d, ox + 10 + lean, oy + 34, 13, 2, jacket_lo)
        px(d, ox + 16 + lean, oy + 34, 2, 2, shirt)
        # bras : écriture, parole ou pose neutre
        if frame in (12, 13, 19):
            px(d, ox + 9 + lean, oy + 24, 3, 8, jacket)
            px(d, ox + 9 + lean, oy + 24, 1, 8, jacket_hi)
            px(d, ox + 22 + lean, oy + 26, 4, 4, skin)
            px(d, ox + 24 + lean, oy + 27, 2, 2, skin_hi)
        elif frame in (14, 22):
            px(d, ox + 8 + lean, oy + 22, 3, 7, jacket)
            px(d, ox + 8 + lean, oy + 22, 1, 7, jacket_hi)
            px(d, ox + 23 + lean, oy + 21, 3, 7, jacket)
            px(d, ox + 8 + lean, oy + 21, 3, 2, skin)
        else:
            px(d, ox + 8 + lean, oy + 24, 3, 10, jacket)
            px(d, ox + 8 + lean, oy + 24, 1, 10, jacket_hi)
            px(d, ox + 23 + lean, oy + 24, 3, 10, jacket)
            px(d, ox + 25 + lean, oy + 24, 1, 10, jacket_lo)
            px(d, ox + 9 + lean, oy + 33, 2, 2, skin)
            px(d, ox + 23 + lean, oy + 33, 2, 2, skin)
        # visage : 4 coupes, sourcils, reflets, nez, bouche et ombre du menton
        hy = 7 + (1 if frame in (16, 20, 21) else 0)
        px(d, ox + 16 + lean, oy + hy + 11, 3, 3, skin_lo)
        px(d, ox + 11 + lean, oy + hy, 12, 12, skin)
        px(d, ox + 11 + lean, oy + hy, 12, 2, skin_hi)
        px(d, ox + 11 + lean, oy + hy + 10, 12, 2, skin_lo)
        px(d, ox + 10 + lean, oy + hy - 2, 14, 4, hair)
        px(d, ox + 10 + lean, oy + hy - 2, 12, 1, hair_hi)
        if style in (1, 3):
            px(d, ox + 10 + lean, oy + hy + 1, 3, 8, hair)
            px(d, ox + 21 + lean, oy + hy + 2, 2, 6, hair_lo)
        else:
            px(d, ox + 10 + lean, oy + hy + 1, 3, 6, hair)
        if style == 2:
            px(d, ox + 19 + lean, oy + hy - 1, 3, 3, hair_hi)
        px(d, ox + 13 + lean, oy + hy + 4, 2, 1, hair_lo)
        px(d, ox + 19 + lean, oy + hy + 4, 2, 1, hair_lo)
        if frame in (3, 4, 5, 9, 10, 11):
            px(d, ox + 17 + lean, oy + hy + 6, 2, 2, C["ink"])
            px(d, ox + 18 + lean, oy + hy + 6, 1, 1, C["paper"])
        else:
            px(d, ox + 13 + lean, oy + hy + 6, 2, 2, C["ink"])
            px(d, ox + 14 + lean, oy + hy + 6, 1, 1, C["paper"])
            px(d, ox + 19 + lean, oy + hy + 6, 2, 2, C["ink"])
            px(d, ox + 20 + lean, oy + hy + 6, 1, 1, C["paper"])
        px(d, ox + 17 + lean, oy + hy + 8, 1, 2, skin_lo)
        if frame in (14, 22):
            px(d, ox + 16 + lean, oy + hy + 10, 3, 1, C["red"])
        elif style == 0:
            px(d, ox + 16 + lean, oy + hy + 10, 3, 1, skin_lo if index % 3 else C["red"])
        # accessoires distincts, tous ancrés sur la tête
        if index % 5 == 2:
            px(d, ox + 12 + lean, oy + hy + 5, 4, 1, C["ink"])
            px(d, ox + 18 + lean, oy + hy + 5, 4, 1, C["ink"])
            px(d, ox + 16 + lean, oy + hy + 5, 2, 1, C["ink"])
        if index % 7 == 4:
            px(d, ox + 9 + lean, oy + hy + 2, 2, 6, C["teal_lo"])
            px(d, ox + 23 + lean, oy + hy + 2, 2, 6, C["teal_lo"])
            px(d, ox + 9 + lean, oy + hy - 1, 16, 2, C["teal_lo"])
            px(d, ox + 10 + lean, oy + hy - 1, 3, 1, C["teal_hi"])
        elif style == 1:
            px(d, ox + 21 + lean, oy + hy - 1, 3, 1, C["gold"])
        d.rectangle([ox + 11 + lean, oy + hy, ox + 22 + lean, oy + hy + 11], outline=C["ink"], width=1)
    # garde-fou : la ligne des hanches sert d'ancrage aux sièges dans RoomScene
    frame18 = img.crop((FW * 6, FH, FW * 7, FH * 2)).getbbox()
    assert frame18 is not None
    x0, y0, x1, y1 = frame18
    assert 7 <= x0 <= 10 and 23 <= x1 <= 27 and 4 <= y0 <= 8 and y1 >= 46, frame18
    return img


def portrait(index: int, colors: tuple, teacher=False) -> Image.Image:
    """Portrait 64×64 en blocs entiers : même personnage que la feuille de sprites."""
    skin, hair, top, bottom, accent = colors
    img = Image.new("RGB", (64, 64), C["wall_lo"])
    d = ImageDraw.Draw(img)
    dither(d, 0, 0, 64, 64, C["wall_lo"], C["wall_hi"], 5)

    def stepped(x0: int, y0: int, x1: int, y1: int, color) -> None:
        for y in range(y0, y1 + 1):
            inset = 10 if y < y0 + 3 or y > y1 - 3 else (5 if y < y0 + 6 or y > y1 - 6 else 2)
            px(d, x0 + inset, y, x1 - x0 + 1 - 2 * inset, 1, color)

    stepped(2, 2, 62, 62, C["ink"])
    stepped(4, 4, 60, 60, C["cream_lo"])
    jacket = C["bordeaux"] if teacher else top
    jacket_hi = C["bordeaux_hi"] if teacher else tuple(min(255, c + 28) for c in top)
    shirt = C["cream"] if teacher else accent
    skin_hi = tuple(min(255, c + 20) for c in skin)
    skin_lo = tuple(max(0, c - 24) for c in skin)
    hair_hi = tuple(min(255, c + 26) for c in hair)
    hair_lo = tuple(max(0, c - 30) for c in hair)
    style = index % 4

    # buste, col et épaules
    px(d, 10, 46, 44, 14, jacket)
    px(d, 10, 46, 44, 2, jacket_hi)
    px(d, 16, 46, 12, 14, shirt)
    px(d, 21, 46, 4, 8, C["gold"] if teacher else accent)
    px(d, 28, 40, 9, 8, skin_lo)

    # visage, cheveux et ombres
    px(d, 20, 12, 24, 30, skin)
    px(d, 20, 12, 24, 3, skin_hi)
    px(d, 20, 38, 24, 4, skin_lo)
    px(d, 20, 12, 2, 28, skin_lo)
    px(d, 42, 12, 2, 28, skin_lo)
    px(d, 18, 8, 28, 8, hair)
    px(d, 18, 8, 24, 2, hair_hi)
    if style in (1, 3):
        px(d, 18, 10, 5, 16, hair)
        px(d, 39, 10, 5, 12, hair_lo)
    else:
        px(d, 18, 10, 4, 12, hair)
        px(d, 42, 10, 4, 10, hair)
    if style == 2:
        px(d, 38, 6, 5, 4, hair_hi)
    d.rectangle([20, 12, 44, 42], outline=C["ink"], width=1)

    # regard, nez et bouche (quatre expressions simples)
    px(d, 25, 22, 5, 1, hair_lo)
    px(d, 35, 22, 5, 1, hair_lo)
    px(d, 25, 25, 4, 4, C["ink"])
    px(d, 36, 25, 4, 4, C["ink"])
    px(d, 26, 25, 2, 2, C["paper"])
    px(d, 37, 25, 2, 2, C["paper"])
    px(d, 32, 30, 2, 3, skin_lo)
    mood = index % 4
    if mood == 0:
        px(d, 28, 35, 9, 2, C["ink"])
        px(d, 30, 37, 5, 1, C["red"])
    elif mood == 1:
        px(d, 29, 36, 8, 1, C["ink"])
    elif mood == 2:
        px(d, 29, 37, 8, 1, C["ink"])
        px(d, 28, 36, 2, 1, C["ink"])
        px(d, 36, 36, 2, 1, C["ink"])
    else:
        px(d, 29, 36, 8, 2, C["red"])
        px(d, 30, 36, 6, 1, C["paper"])

    # accessoires
    if index % 5 == 2:
        px(d, 23, 24, 7, 1, C["ink"])
        px(d, 35, 24, 7, 1, C["ink"])
        px(d, 30, 24, 5, 1, C["ink"])
    if index % 7 == 4:
        px(d, 16, 20, 4, 14, C["teal_lo"])
        px(d, 45, 20, 4, 14, C["teal_lo"])
        px(d, 16, 16, 33, 4, C["teal_lo"])
        px(d, 18, 16, 6, 1, C["teal_hi"])
    elif style == 1:
        px(d, 40, 7, 6, 2, C["gold"])
    return img


PALETTES = [
    ((224, 182, 146), (72, 48, 42), (90, 122, 160), (58, 68, 92), (222, 196, 120)),
    ((146, 100, 74), (36, 30, 34), (168, 87, 96), (72, 58, 70), (214, 226, 214)),
    ((242, 204, 170), (186, 132, 70), (76, 138, 124), (54, 74, 78), (238, 214, 156)),
    ((178, 126, 92), (48, 38, 36), (116, 92, 148), (66, 54, 84), (226, 214, 176)),
    ((206, 158, 124), (92, 58, 44), (72, 104, 152), (52, 64, 88), (230, 206, 142)),
    ((128, 88, 66), (32, 28, 32), (158, 112, 72), (76, 62, 58), (204, 216, 206)),
    ((236, 194, 158), (110, 74, 52), (86, 120, 88), (58, 76, 62), (236, 218, 164)),
    ((194, 144, 110), (64, 44, 40), (140, 76, 112), (72, 54, 74), (218, 208, 190)),
    ((232, 190, 154), (52, 40, 46), (196, 126, 74), (84, 66, 62), (196, 224, 218)),
    ((166, 116, 86), (150, 96, 56), (96, 130, 174), (46, 62, 88), (244, 208, 140)),
    ((248, 216, 184), (88, 56, 48), (66, 146, 118), (56, 82, 74), (232, 198, 160)),
    ((140, 96, 72), (28, 34, 38), (182, 116, 126), (70, 54, 68), (212, 228, 210)),
    ((216, 172, 136), (122, 72, 46), (104, 96, 168), (64, 58, 92), (238, 222, 172)),
    ((190, 138, 102), (42, 34, 36), (144, 162, 88), (70, 78, 54), (198, 214, 232)),
    ((234, 200, 170), (168, 118, 84), (122, 84, 152), (76, 56, 90), (246, 216, 178)),
    ((112, 78, 62), (24, 26, 30), (186, 142, 92), (82, 64, 58), (206, 220, 214)),
    ((226, 184, 150), (76, 52, 58), (72, 128, 148), (52, 72, 84), (220, 234, 216)),
    ((158, 108, 82), (196, 148, 92), (150, 92, 118), (64, 52, 68), (232, 204, 148)),
    ((244, 210, 176), (58, 44, 50), (92, 110, 172), (60, 68, 96), (240, 220, 160)),
    ((204, 154, 118), (96, 62, 52), (104, 144, 96), (68, 76, 58), (226, 212, 186)),
]


def title_background() -> Image.Image:
    img = build_room("ulis", 12)
    d = ImageDraw.Draw(img)
    shade = Image.new("RGBA", (W, H), (14, 22, 32, 158))
    img = Image.alpha_composite(img.convert("RGBA"), shade).convert("RGB")
    d = ImageDraw.Draw(img)
    # motifs lumineux discrets, uniquement décoratifs
    for i in range(26):
        x = random.randint(8, W - 8)
        y = random.randint(20, H - 20)
        px(d, x, y, 1, 1, C["gold"])
    return img


def icon(size: int) -> Image.Image:
    img = Image.new("RGB", (size, size), C["ink"])
    d = ImageDraw.Draw(img)
    s = size / 64
    def r(x, y, w, h, col):
        d.rectangle([int(x*s), int(y*s), int((x+w)*s), int((y+h)*s)], fill=col)
    r(8, 8, 48, 48, C["bordeaux"])
    r(12, 12, 40, 40, C["cream"])
    r(16, 18, 32, 4, C["ink"])
    r(20, 26, 24, 3, C["teal"])
    r(20, 33, 18, 3, C["teal"])
    r(20, 40, 21, 3, C["gold"])
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ("ulis", "classe", "techno", "professeurs", "regulation", "neuro", "bibliotheque"):
        save(build_room(name, 100 + len(name)), OUT / "backgrounds" / f"{name}.png")
    save(title_background(), OUT / "backgrounds" / "title.png")
    save(sprite_sheet(True, 0, ((226, 184, 148), (64, 46, 44), C["bordeaux"], (56, 62, 78), C["cream"])), OUT / "sprites" / "teacher_f.png")
    save(sprite_sheet(True, 1, ((198, 148, 116), (38, 32, 36), C["bordeaux"], (52, 58, 76), C["cream"])), OUT / "sprites" / "teacher_m.png")
    for i in range(1, 21):
        colors = PALETTES[i - 1]
        save(sprite_sheet(False, i, colors), OUT / "sprites" / f"student_{i:02d}.png")
        save(portrait(i, colors), OUT / "portraits" / f"portrait_{i:02d}.png")
    for size in (192, 512):
        save(icon(size), OUT / "icons" / f"icon-{size}.png")
    manifest = {
        "format": "engagement-eleves-assets",
        "logicalSize": [W, H],
        "frameSize": [FW, FH],
        "framesPerSheet": 24,
        "rooms": ["ulis", "classe", "techno", "professeurs", "regulation", "neuro", "bibliotheque"],
        "seats": {
            "classe": [[x, y] for y in (150, 206, 262, 318) for x in (92, 224, 356, 488)],
            "ulis": [[x, y] for y in (176, 272) for x in (112, 256, 400, 544)],
            "techno": [[x, y] for y in (182, 278) for x in (128, 320, 512)],
            "professeurs": [[x, 214] for x in (216, 424)],
            "neuro": [[x, 262] for x in (168, 472)],
            "bibliotheque": [[x, 258] for x in (232, 408)],
        },
        "note": "Pixel art original généré de façon déterministe (Pillow). Chaque siège est le centre de table ; le bas du sprite est ancré 16 pixels plus haut.",
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    count = sum(1 for _ in OUT.rglob("*.png"))
    print(f"[art] {count} images générées dans {OUT}")


if __name__ == "__main__":
    main()
