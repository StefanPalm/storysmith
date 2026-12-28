# uv run --with numpy,scipy python production/little-step/score.py track.wav out.wav   (track.wav is the narration)
# The bakery, then and now. Same room, same step, same tune.
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "kit"))
from foley import *
import foley

m = Mix(34.5)
r = foley.rng
DAWN = 21.333
# --- places: the oven and a street through the glass. Morning, years later, starts almost empty.
for p in (-0.6, 0.6):
    m.bed(room_tone(34.5), [(0, 0.10), (21.2, 0.10), (21.34, 0.06), (34, 0.07)], p)
    m.bed(
        birds(34.5, 0.55),
        [
            (0, 0.020),
            (21.2, 0.020),
            (21.34, 0.035),
            (22.0, 0.055),
            (25.3, 0.05),
            (25.5, 0.012),
            (28.4, 0.02),
            (34, 0.05),
        ],
        p,
        0.5,
    )
m.bed(
    fire(34.5),
    [
        (0, 0.16),
        (4.9, 0.10),
        (6.8, 0.10),
        (8.4, 0.08),
        (16.4, 0.07),
        (21.3, 0.06),
        (21.35, 0.035),
        (34, 0.05),
    ],
    0.35,
)
# --- she walks the length of the bench and climbs the step
steps = [0.2, 0.58, 0.93, 1.27, 1.65, 2.24, 2.62]
for i, t in enumerate(steps):
    m.put(t, step_tile(0.9 + 0.15 * r.normal(), 0.95 + 0.08 * (i % 2)), 0.30, 0.5 - 0.13 * i, 0.3)
m.put(0.2, cloth(1.9), 0.10, 0.3)
m.put(3.14, step_wood(1.0), 0.5, 0.1)
m.put(3.72, step_wood(0.9, 1.06), 0.46, 0.1)
m.put(3.30, slide_wood(0.16, lambda u: 0.4), 0.05, 0.1)
m.put(4.9, cloth(0.8), 0.10, 0.1)
m.put(5.2, cloth(0.5), 0.10, 0)
m.put(5.35, breath(0.5, 1700, 0.4, 0.3), 0.05, 0)
m.put(6.34, glass(0.8, 0.8), 0.26, 0.1)
m.put(6.36, glass(0.4, 1.1), 0.12, 0.12)
m.put(6.42, slide_wood(0.35, lambda u: 1 - u, 1.4), 0.10, 0.1)
m.put(7.1, breath(0.45, 1900, 0.4, 0.28), 0.10, 0)
# --- the step comes through: weight in her hands, then it runs by itself and slows
PUSH = lambda a, b, c: (
    lambda u: (
        (u * (c - a) / (b - a)) ** 1.0
        if u < (b - a) / (c - a)
        else max(0, 1 - (u - (b - a) / (c - a)) / (1 - (b - a) / (c - a)))
    )
)
m.put(8.75, cloth(0.55), 0.12, 0.1)
m.put(9.42, fingertip(0.8), 0.2, 0.1)
m.put(9.6, slide_wood(1.95, PUSH(9.6, 10.5, 11.55)), 0.42, 0, 0.35)
m.put(9.6, thump(105, 0.6), 0.24, 0.1)
m.put(11.46, step_tile(0.5, 1.5), 0.16, 0)
m.put(11.72, step_tile(0.6, 1.6), 0.20, 0)
m.put(11.50, breath(0.2, 2300, 0.4, 0.1), 0.06, 0)
m.put(12.95, breath(0.3, 1100, 0.5, 0.06), 0.05, -0.1)
m.put(12.3, cloth(0.5), 0.07, 0)
# --- up
for t, v in [(14.30, 0.4), (14.48, 0.4)]:
    m.put(t, step_tile(v, 1.6), 0.16, 0)
m.put(14.84, step_wood(0.7, 1.35), 0.42, 0)
m.put(15.53, step_wood(0.6, 1.42), 0.38, 0)
m.put(15.0, cloth(0.6), 0.10, 0)
m.put(15.72, fingertip(0.5), 0.10, -0.05)
m.put(15.84, fingertip(0.5), 0.10, 0.05)
m.put(16.95, breath(0.45, 1900, 0.45, 0.35), 0.13, 0)
m.put(17.72, cloth(0.3), 0.06, 0)
m.put(18.05, breath(0.4, 1200, 0.5, 0.06), 0.07, 0)
# --- this morning: her own hand on the cord
for t, v in [(21.36, 0.5)]:
    m.put(t, step_tile(v), 0.12, -0.2)
m.put(21.86, fingertip(0.4), 0.08, -0.2)
m.put(21.95, blind(0.78), 0.30, -0.1, 0.4)
m.put(22.72, wood(0.6, 1.2), 0.22, -0.1, 0.4)
m.put(22.74, china(0.15, 1.5), 0.06, 0.2)
m.put(23.9, cloth(0.35), 0.08, 0)
m.put(24.28, china(0.8, 0.85), 0.28, 0)
m.put(24.30, wood(0.6), 0.24, 0)
m.put(24.5, cloth(0.4), 0.08, 0)
m.put(24.75, breath(0.5, 1000, 0.5, 0.08), 0.06, 0)
# --- a sound she knows: two small shoes, shifting on the tiles
m.put(25.50, step_tile(0.55, 1.6), 0.20, 0.15, 0.5)
m.put(25.74, step_tile(0.45, 1.7), 0.16, 0.15, 0.5)
m.put(26.2, cloth(0.6), 0.11, 0)
for t in (27.06, 27.68, 28.24):
    m.put(t, step_tile(0.30, 1.7), 0.10, 0.05 if t > 27.3 else -0.05)
    m.put(t + 0.02, slide_wood(0.12, lambda u: 0.5, 2.2), 0.03, 0)
m.put(28.5, cloth(0.4), 0.10, 0.1)
m.put(28.68, fingertip(0.8), 0.2, 0.1)
m.put(28.75, slide_wood(1.45, PUSH(28.75, 29.35, 30.2)), 0.42, 0, 0.35)
m.put(28.75, thump(105, 0.6), 0.24, 0.1)
m.put(29.99, step_tile(0.5, 1.6), 0.16, 0)
m.put(30.24, step_tile(0.6, 1.7), 0.22, 0)
m.put(30.02, breath(0.2, 2500, 0.4, 0.1), 0.06, 0)
m.put(30.66, step_wood(0.6, 1.45), 0.32, 0)
m.put(30.98, step_wood(0.5, 1.5), 0.28, 0)
m.put(31.0, fingertip(0.4), 0.08, 0)
m.put(31.35, breath(0.45, 2100, 0.45, 0.35), 0.14, 0)
m.put(32.2, breath(0.35, 1500, 0.5, 0.05), 0.07, 0)
m.put(33.4, breath(0.7, 950, 0.5, 0.12), 0.05, -0.2)
# --- the tune: two steps up and a landing. Alone at first, then with the room under it. When the years pass it starts again on the same two notes.
P = lambda t, n, d, v=0.4, g=0.20, ring=False, pan=0.0: m.put(
    t, piano(n, d, v, 0.8, ring=ring), g, pan, 0.4, "mus"
)
P(8.55, "C4", 0.9, 0.26)
P(9.6, "F4", 0.5, 0.34)
P(10.05, "G4", 0.5, 0.36)
P(10.5, "A4", 2.6, 0.40, ring=True)
P(10.5, "F3", 2.4, 0.26, ring=True)
P(12.35, "C5", 0.4, 0.30)
P(12.8, "A4", 2, 0.28, ring=True)
P(12.8, "D3", 2.2, 0.22, ring=True)
P(14.84, "F4", 0.5, 0.30)
P(15.53, "G4", 0.7, 0.32)  # her two feet are the first two notes
for t, n, v in [
    (16.95, "A4", 0.46),
    (17.75, "C5", 0.44),
    (18.25, "A4", 0.34),
    (18.75, "F5", 0.48),
    (19.35, "E5", 0.36),
    (19.75, "C5", 0.34),
    (20.15, "D5", 0.34),
]:
    P(t, n, 1.2, v, ring=True, pan=0.1)
for t, a in [
    (16.95, ["F2", "C3", "A3"]),
    (18.75, ["Bb2", "F3", "D4"]),
    (20.15, ["C3", "G3", "E4"]),
]:
    [P(t + 0.012 * i, n, 2, 0.26, 0.15, True, -0.15) for i, n in enumerate(a)]
for n, g in [("F3", 0.06), ("C4", 0.05), ("A4", 0.035)]:
    m.put(16.7, strings(n, 3.6, 1.4, 1.2), g * 0.6, 0.3, 0.5, "mus")
m.cut(DAWN)  # the last chord does not survive the years
P(28.75, "F4", 0.5, 0.30)
P(29.2, "G4", 0.5, 0.32)
P(29.65, "A4", 1.5, 0.34, ring=True)
for t, n, v in [
    (31.35, "A4", 0.42),
    (31.95, "C5", 0.42),
    (32.45, "F5", 0.46),
    (33.0, "E5", 0.3),
    (33.35, "C5", 0.28),
    (33.7, "F4", 0.26),
]:
    P(t, n, 1.2, v, ring=True, pan=0.1)
for t, a in [(31.35, ["F2", "C3", "A3"]), (32.45, ["Bb2", "F3", "D4"]), (33.7, ["F2", "C3"])]:
    [P(t + 0.012 * i, n, 2, 0.26, 0.15, True, -0.15) for i, n in enumerate(a)]
for n, g in [("F3", 0.06), ("C4", 0.05), ("A4", 0.035)]:
    m.put(31.1, strings(n, 2.2, 1.0, 1.2), g * 0.6, 0.3, 0.5, "mus")
m.hush(25.32, 26.7, 0.35)
m.voice(sys.argv[1])
m.write(
    sys.argv[2],
    room=(0.42, 0.30),
    hits=[3.14, 3.72, 6.34, 11.72, 14.84, 15.53, 21.95, 24.28, 25.50, 28.75, 30.24],
)
