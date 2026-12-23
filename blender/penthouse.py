"""THE PENTHOUSE -- an invented full-floor residence on level 36 (z = 107 m), inside the surveyed shell.

Nothing here is claimed as the real Bellagio: it is an artistic layer placed behind the real arcade
windows (107-123.5 m), reached by a private lift from the lobby passage, with a roof terrace ring
around the drum and the (real) open belvedere under the lantern.

Zones (wing-local coordinates: s = metres from the core along the wing, t = metres across, +left):
  N  Lake Como Salon   : salon (fresco vault, chandeliers, piano, fireplace) | dining | Rat Pack bar (end block)
  S  Fiori              : glass gallery | spa with indoor pool | lift foyer + kitchen (end block)
  W  Desert Moon        : library | master bedroom | bath | dressing (end block)
  core                  : rotunda atrium to the lantern, helical stair to the terrace
"""
import math, os, random
import bpy
from mathutils import Vector, noise
import survey as S
import tower
from geo import MB, sweep_profile, balustrade, v2, circle_pts, ccw, offset_closed

TAU = math.tau
DATA = os.path.join(os.path.dirname(__file__), '..', 'data')
rnd = random.Random(36)

FL = 107.02                     # finished floor, level 36
CEIL_MAIN = 122.6               # double-height rooms behind the arcade
CEIL_END = 113.0                # end blocks (one row lower)
TERRACE = 131.6                 # deck ring around the drum, above the hip-roof ridges
LIFT = Vector((16.2, -92.5))    # shaft centre (inside the south end block, opens onto the lobby passage)


# ------------------------------------------------------------------ wing frames
class Wing:
    def __init__(self, pts, depth):
        self.p = [v2(p) for p in pts]
        self.d1 = (self.p[1] - self.p[0]).normalized()
        self.d2 = (self.p[2] - self.p[1]).normalized()
        self.L1 = (self.p[1] - self.p[0]).length
        self.L = self.L1 + (self.p[2] - self.p[1]).length
        self.w = depth

    def frame(self, s):
        if s <= self.L1:
            d = self.d1
            o = self.p[0] + d * s
        else:
            d = self.d2
            o = self.p[1] + d * (s - self.L1)
        n = Vector((-d.y, d.x))
        return o, d, n

    def at(self, s, t, z):
        o, d, n = self.frame(s)
        q = o + n * t
        return (q.x, q.y, z)

    def ang(self, s):
        _, d, _ = self.frame(s)
        return math.atan2(d.y, d.x)


WINGS = {'N': Wing(S.WING_N, S.WING_DEPTH['N']), 'S': Wing(S.WING_S, S.WING_DEPTH['S']), 'W': Wing(S.WING_W, S.WING_DEPTH['W'])}


def img_mat(name, file, rough=.4, coat=0.0, scale=1.0):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.join(DATA, file), check_existing=True)
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, 1)
    nt.links.new(uv.outputs['UV'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def P(mat, name, color, rough=.5, metal=0., coat=0., emit=None, strength=0., sheen=0.):
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Tint'].default_value = (*[min(1, c * 1.8 + .05) for c in color], 1)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    mat[name] = m
    return m


def materials(M):
    X = {}
    X['parquet'] = img_mat('ph_parquet', 'ph_parquet.jpg', .35, .3, scale=1.0)
    X['checker'] = img_mat('ph_checker', 'ph_checker.jpg', .1, .4, scale=1.0)
    X['travertine'] = img_mat('ph_travertine', 'ph_travertine.jpg', .5, 0, scale=.67)
    X['fresco'] = img_mat('ph_fresco', 'ph_fresco.jpg', .8)
    X['books'] = img_mat('ph_books', 'ph_books.jpg', .7)
    P(X, 'damask', (.70, .55, .33), .55, sheen=.4)           # Lake Como silk walls
    P(X, 'burgundy', (.22, .03, .04), .5, sheen=.5)
    P(X, 'walnut', (.10, .045, .02), .35, coat=.5)
    P(X, 'emerald_velvet', (.01, .12, .06), .8, sheen=1.0)
    P(X, 'ivory', (.86, .82, .74), .45)
    P(X, 'white_marble', (.90, .89, .86), .08, coat=.6)
    P(X, 'indigo', (.03, .04, .16), .6, sheen=.4)            # Desert Moon
    P(X, 'midnight_velvet', (.02, .02, .08), .85, sheen=1.0)
    P(X, 'gold', (.85, .64, .30), .22, metal=1.)
    P(X, 'brass', (.72, .52, .24), .3, metal=1.)
    P(X, 'chrome', (.8, .8, .82), .08, metal=1.)
    P(X, 'linen', (.90, .88, .83), .8, sheen=.6)
    P(X, 'cream_sofa', (.82, .76, .64), .75, sheen=.8)
    P(X, 'black_lacquer', (.01, .01, .012), .08, coat=1.)
    P(X, 'onyx', (.85, .60, .30), .1, coat=.6, emit=(1.0, .62, .28), strength=1.2)   # backlit onyx bar
    P(X, 'mirror', (.95, .95, .95), .01, metal=1.)
    P(X, 'crystal', (1, 1, 1), .02, emit=(1.0, .9, .72), strength=8.)
    P(X, 'warm_light', (1, 1, 1), .5, emit=(1.0, .78, .5), strength=18.)
    P(X, 'moon_light', (1, 1, 1), .5, emit=(.85, .9, 1.0), strength=10.)
    P(X, 'fire', (1, .5, .1), .5, emit=(1.0, .45, .1), strength=25.)
    P(X, 'plant', (.03, .09, .02), .8)
    P(X, 'teak', (.30, .16, .07), .6)
    P(X, 'stone', (.72, .65, .54), .7)
    P(X, 'cushion_white', (.88, .87, .84), .85, sheen=.5)
    P(X, 'art1', (.55, .30, .12), .6)
    P(X, 'art2', (.10, .20, .35), .6)
    P(X, 'art3', (.60, .50, .20), .6)
    X['pool'] = M['pool_water']
    X['glass_art'] = M['chihuly']
    return X


# ------------------------------------------------------------------ furniture kit (all in wing-local frames)
class Room:
    """Places geometry in a wing at (s, t, z) with the wing's rotation."""

    def __init__(self, wing, mbs):
        self.w, self.mb = wing, mbs

    def p(self, s, t, z):
        return self.w.at(s, t, z)

    def box(self, key, s, t, z, ds, dt, dz, m=0):
        """Box centred at (s,t) with size along s (ds), across (dt), height dz; z = bottom."""
        c = self.p(s, t, z + dz / 2)
        self.mb[key].box(c, (ds, dt, dz), m, rot=self.w.ang(s))

    def cyl(self, key, s, t, z, r, h, n=16, m=0, r_top=None):
        c = self.p(s, t, z)
        self.mb[key].cylinder(c, r, h, n=n, m=m, r_top=r_top)

    def lathe(self, key, s, t, prof, n=24, m=0):
        c = self.p(s, t, 0)
        self.mb[key].lathe(c, prof, n, m)


def sofa(R, s, t, z, length=3.2, facing=1, mat='cream_sofa'):
    """facing = +1 faces +t (across the wing), -1 faces -t."""
    d = .95
    R.box(mat, s, t, z + .12, length, d, .32)                                    # seat base
    R.box(mat, s, t - facing * .38, z + .44, length, .22, .5)                    # back
    for ds in (-length / 2 + .12, length / 2 - .12):
        R.box(mat, s + ds, t, z + .44, .24, d, .22)                               # arms
    for k in range(3):                                                           # seat cushions
        R.box(mat, s - length / 3 + k * length / 3, t + facing * .08, z + .44, length / 3 - .04, .72, .14)
    for k in range(4):                                                           # scatter cushions
        R.box('cushion', s - length / 2 + .45 + k * (length - .9) / 3, t - facing * .22, z + .58, .42, .14, .4)
    for ds in (-length / 2 + .1, length / 2 - .1):
        for dt in (-.38, .38):
            R.cyl('gold', s + ds, t + dt, z, .035, .12, n=8)


def armchair(R, s, t, z, facing=1, mat='cream_sofa'):
    R.box(mat, s, t, z + .15, .85, .85, .3)
    R.box(mat, s, t - facing * .35, z + .45, .85, .16, .55)
    R.box(mat, s - .38, t, z + .45, .12, .8, .22)
    R.box(mat, s + .38, t, z + .45, .12, .8, .22)
    R.box(mat, s, t + facing * .05, z + .45, .62, .62, .12)


def rug(R, s, t, z, ls, lt, c1='rug_a', border='rug_b'):
    R.box(border, s, t, z, ls, lt, .018)
    R.box(c1, s, t, z + .002, ls - .5, lt - .5, .018)


def coffee_table(R, s, t, z, ls=1.6, lt=.9):
    R.box('white_marble', s, t, z + .38, ls, lt, .05)
    R.box('gold', s, t, z, ls - .2, lt - .2, .04)
    for ds in (-ls / 2 + .15, ls / 2 - .15):
        for dt in (-lt / 2 + .15, lt / 2 - .15):
            R.cyl('gold', s + ds, t + dt, z, .025, .38, n=8)


def chandelier(R, s, t, z_ceiling, r=1.2, tiers=3, drop=3.0):
    """Crystal chandelier: rod, gilt frame rings, crystal drops, candle bulbs."""
    zc = z_ceiling - drop
    R.cyl('gold', s, t, zc, .03, drop, n=6)
    for k in range(tiers):
        rr = r * (1 - k * .28)
        zk = zc + k * .55
        c = R.p(s, t, zk)
        pts = circle_pts((c[0], c[1]), rr, 24)
        sweep_profile(R.mb['gold'], pts, zk, [(-.04, 0), (.04, 0), (.04, .05), (-.04, .05)], 0)
        n = int(10 + rr * 10)
        for i in range(n):
            a = i / n * TAU
            x, y = c[0] + rr * math.cos(a), c[1] + rr * math.sin(a)
            R.mb['crystal'].cylinder((x, y, zk + .05), .025, .09, n=6, m=0)
            R.mb['crystal'].cylinder((x, y, zk - .35), .03, .3, n=6, m=0, r_top=.005)
    R.mb['crystal'].dome(R.p(s, t, 0), r * .35, .5, n=16, rings=4, m=0, z0=zc - .5)


def floor_lamp(R, s, t, z):
    R.cyl('brass', s, t, z, .16, .03, n=16)
    R.cyl('brass', s, t, z, .015, 1.55, n=6)
    R.cyl('linen', s, t, z + 1.45, .24, .32, n=16, r_top=.16)
    R.cyl('warm', s, t, z + 1.5, .1, .18, n=8)


def plant(R, s, t, z, h=2.2):
    """Potted palm / fiddle-leaf: stems with many small blade leaves."""
    R.lathe('stone', s, t, [(.3, z), (.36, z + .1), (.28, z + .55), (.34, z + .6), (0, z + .6)], 16)
    c = Vector(R.p(s, t, z + .6))
    for k in range(9):
        a = k / 9 * TAU + rnd.random() * .5
        tip = c + Vector((.5 * math.cos(a), .5 * math.sin(a), h * (.55 + .45 * rnd.random())))
        R.mb['plant'].box_between(c, tip, .03, .03, 0)
        for j in range(6):
            b = a + rnd.uniform(-1.2, 1.2)
            base = c.lerp(tip, .45 + j * .1)
            L = .35 + rnd.random() * .25
            d = Vector((math.cos(b), math.sin(b), .35 - rnd.random() * .5)).normalized()
            side = d.cross(Vector((0, 0, 1))).normalized() * .09
            p1, p2 = base + d * L * .5, base + d * L
            R.mb['plant'].poly([base, p1 - side, p2, p1 + side], 0)


def blobl(mb, c, s, m=0, n1=8, n2=5):
    rings = []
    seed = Vector(c) * .7
    for i in range(n2 + 1):
        th = math.pi * i / n2
        ring = []
        for j in range(n1):
            ph = TAU * j / n1
            d = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
            k = 1 + .3 * noise.noise(d * 2.3 + seed)
            ring.append((c[0] + d.x * s[0] * k, c[1] + d.y * s[1] * k, c[2] + d.z * s[2] * k))
        rings.append(ring)
    for i in range(n2):
        for j in range(n1):
            k2 = (j + 1) % n1
            mb.quad(rings[i][j], rings[i + 1][j], rings[i + 1][k2], rings[i][k2], m)


def artwork(R, s, t, z, w, h, facing, mat):
    """Framed canvas on a wall plane at t (facing = direction into the room)."""
    R.box('gold', s, t, z, w + .16, .06, h + .16)
    R.box(mat, s, t + facing * .035, z + .08, w, .02, h)


def partition(R, s, z0, z1, mat, door_w=3.2, door_h=5.2, thick=.35):
    """Cross wall at s with a central doorway (gilded architrave)."""
    w = R.w.w - .9
    side = (w - door_w) / 2
    for sg in (-1, 1):
        R.box(mat, s, sg * (door_w / 2 + side / 2), z0, thick, side, z1 - z0)
    R.box(mat, s, 0, z0 + door_h, thick, door_w, z1 - z0 - door_h)
    for sg in (-1, 1):
        R.box('gold', s, sg * (door_w / 2 + .09), z0, thick + .1, .18, door_h + .18)
    R.box('gold', s, 0, z0 + door_h, thick + .1, door_w + .36, .18)


def wall_lining(R, s0, s1, z0, z1, mat, inset=.55):
    """Silk/paneled lining along both long walls between the window bays (piers only) + skirting + cornice."""
    for sg in (-1, 1):
        t = sg * (R.w.w / 2 - inset)
        # piers between the 10.9 m bays: lining panels leave the windows clear (integer bay loop)
        for nb in range(int(math.floor(s0 / S.BAY)), int(math.ceil(s1 / S.BAY))):
            c = (nb + .5) * S.BAY
            win0, win1 = c - 3.3, c + 3.3
            for a, b in ((max(s0, nb * S.BAY), min(s1, win0)), (max(s0, win1), min(s1, (nb + 1) * S.BAY))):
                if b - a > .1:
                    R.box(mat, (a + b) / 2, t, z0, b - a, .08, z1 - z0)
            for dd in (-3.25, 3.25):                                              # silk drapes framing each window
                if s0 < c + dd < s1:
                    R.box('drape', c + dd, t - sg * .12, z0, .7, .18, z1 - z0 - .4)
            if s0 < c < s1:
                R.box('gold', c, t - sg * .1, z1 - .5, 7.6, .16, .16)             # pelmet rod
        R.box('gold', (s0 + s1) / 2, t - sg * .06, z0, s1 - s0, .06, .22)        # skirting
        R.box('gold', (s0 + s1) / 2, t - sg * .08, z1 - .3, s1 - s0, .14, .3)    # cornice


def floor_ceiling(R, s0, s1, z_floor, z_ceil, fmat, cmat, vault=False, vault_mat=None):
    w = R.w.w - .9
    a, b, c, d = R.p(s0, -w / 2, z_floor), R.p(s1, -w / 2, z_floor), R.p(s1, w / 2, z_floor), R.p(s0, w / 2, z_floor)
    L = s1 - s0
    R.mb[fmat].quad(a, b, c, d, 0, uv=[(0, 0), (L / 8, 0), (L / 8, w / 8), (0, w / 8)])
    if not vault:
        a, b, c, d = [R.p(ss, tt, z_ceil) for ss, tt in ((s0, -w / 2), (s0, w / 2), (s1, w / 2), (s1, -w / 2))]
        R.mb[cmat].quad(a, b, c, d, 0)
        return
    # segmental barrel vault (fresco) springing from a gilded cornice
    spring = z_ceil - 3.2
    k = 14
    rise = 3.2
    for i in range(k):
        t0, t1 = -w / 2 + w * i / k, -w / 2 + w * (i + 1) / k
        z0 = spring + rise * math.sin(math.pi * i / k)
        z1 = spring + rise * math.sin(math.pi * (i + 1) / k)
        R.mb[vault_mat].quad(R.p(s0, t0, z0), R.p(s1, t0, z0), R.p(s1, t1, z1), R.p(s0, t1, z1), 0,
                             uv=[(0, i / k), (1, i / k), (1, (i + 1) / k), (0, (i + 1) / k)])
    for sg in (-1, 1):
        R.box('gold', (s0 + s1) / 2, sg * (w / 2 - .2), spring - .35, L, .4, .35)
    # transverse gilded ribs every 5.45 m
    ss = s0 + 2.7
    while ss < s1 - 1:
        for i in range(k):
            t0, t1 = -w / 2 + w * i / k, -w / 2 + w * (i + 1) / k
            R.mb['gold'].box_between(R.p(ss, t0, spring + rise * math.sin(math.pi * i / k) - .05),
                                     R.p(ss, t1, spring + rise * math.sin(math.pi * (i + 1) / k) - .05), .22, .12, 0)
        ss += 5.45


# ------------------------------------------------------------------ zones
def lake_como(R):
    """North wing: grand salon, dining, Rat Pack bar."""
    Wg = R.w
    # --- grand salon s 12..48
    s0, s1 = 12.0, 48.0
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN, 'parquet', 'ivory', vault=True, vault_mat='fresco')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.3, 'damask')
    rug(R, 22, 0, FL, 9, 6.5)
    rug(R, 38, 0, FL, 9, 6.5)
    for sc in (22, 38):
        sofa(R, sc, -2.4, FL, 3.4, 1)
        sofa(R, sc, 2.4, FL, 3.4, -1)
        armchair(R, sc - 3.2, 0, FL, 1)
        armchair(R, sc + 3.2, 0, FL, -1)
        coffee_table(R, sc, 0, FL)
        chandelier(R, sc, 0, CEIL_MAIN - .2, r=1.5, tiers=3, drop=3.6)
    # fireplace on the partition at s 30 (a freestanding marble chimneypiece in the middle)
    R.box('white_marble', 30, -7.6, FL, 3.2, .7, 1.6)
    R.box('fire', 30, -7.4, FL + .25, 1.6, .3, .8)
    R.box('white_marble', 30, -7.8, FL + 1.6, 3.6, .4, 3.6)
    R.box('gold', 30, -7.55, FL + 2.6, 2.0, .06, 1.4)
    # grand piano (black lacquer) by the east windows
    R.box('black_lacquer', 44, 5.2, FL + .72, 2.7, 1.55, .3)
    R.box('black_lacquer', 43.6, 5.6, FL + 1.02, 1.8, 1.0, .06)
    for ds, dt in ((-1.1, -.6), (-1.1, .6), (1.1, 0)):
        R.box('black_lacquer', 44 + ds, 5.2 + dt, FL, .14, .14, .72)
    R.box('ivory', 42.75, 5.2, FL + .8, .22, 1.3, .04)
    for (sa, ta) in ((15, -7.8), (26, 7.8), (34, -7.8), (46, 7.8)):
        artwork(R, sa, ta, FL + 3.2, 2.6, 1.8, -1 if ta > 0 else 1, rnd.choice(['art1', 'art2', 'art3']))
    for (sa, ta) in ((13.5, 7.2), (13.5, -7.2), (47, -7.2)):
        plant(R, sa, ta, FL)
    for (sa, ta) in ((18.5, -3.8), (41.5, 3.8)):
        floor_lamp(R, sa, ta, FL)
    partition(R, 48.0, FL, CEIL_MAIN - 3.3, 'damask')
    # --- dining s 48..83
    s0, s1 = 48.2, Wg.L1 - .3
    floor_ceiling(R, s0, s1, FL, CEIL_MAIN - 3.3, 'checker', 'ivory')
    wall_lining(R, s0, s1, FL, CEIL_MAIN - 3.6, 'burgundy')
    R.box('walnut', 65.5, 0, FL + .72, 12.0, 1.8, .08)                 # table for 16
    for ds in (-5.0, 5.0):
        R.box('walnut', 65.5 + ds, 0, FL, .5, 1.0, .72)
    for k in range(8):
        for sg in (-1, 1):
            sc = 60.25 + k * 1.5
            R.box('burgundy_chair', sc, sg * 1.25, FL + .42, .5, .5, .1)
            R.box('burgundy_chair', sc, sg * 1.52, FL + .52, .5, .08, .75)
            for dd in (-.2, .2):
                R.cyl('gold', sc + dd, sg * 1.25, FL, .025, .42, n=6)
    for sc in (60.5, 70.5):
        chandelier(R, sc, 0, CEIL_MAIN - 3.3, r=1.1, tiers=2, drop=2.4)
    for k in range(7):                                                      # candelabra + flowers
        R.cyl('gold', 60 + k * 1.8, 0, FL + .8, .05, .35, n=8)
        R.cyl('warm', 60 + k * 1.8, 0, FL + 1.15, .02, .08, n=6)
    blobl(R.mb['flowers'], R.p(65.5, 0, FL + 1.05), (.9, .35, .25))
    R.box('walnut', 55, -7.4, FL, 4.0, .6, .95)                             # sideboard
    R.box('mirror', 55, -7.75, FL + 1.3, 3.2, .04, 2.2)
    partition(R, Wg.L1, FL, CEIL_END, 'walnut', door_w=2.6, door_h=3.2)
    # --- Rat Pack bar (end block) s L1..L
    s0, s1 = Wg.L1 + .2, Wg.L - .5
    floor_ceiling(R, s0, s1, FL, CEIL_END, 'parquet', 'walnut')
    wall_lining(R, s0, s1, FL, CEIL_END - .3, 'walnut')
    bs = s0 + 6
    R.box('onyx', bs, -4.8, FL, 8.0, .8, 1.1)                               # backlit onyx bar
    R.box('black_lacquer', bs, -4.8, FL + 1.1, 8.3, 1.0, .06)
    R.box('mirror', bs, -8.4, FL + 1.2, 7.0, .05, 2.6)
    for k in range(6):                                                      # bottle shelves
        for j in range(12):
            R.cyl('bottle', bs - 3.2 + j * .55, -8.2, FL + 1.3 + k * .42, .045, .32, n=6)
        R.box('glass_shelf', bs, -8.2, FL + 1.28 + k * .42, 7.0, .3, .02)
    for k in range(6):                                                      # bar stools
        R.cyl('brass', bs - 3.1 + k * 1.2, -3.8, FL, .03, .75, n=6)
        R.cyl('emerald_velvet', bs - 3.1 + k * 1.2, -3.8, FL + .75, .22, .09, n=12)
    for k in range(3):                                                      # emerald velvet booths
        sb = s0 + 3 + k * 5.5
        R.box('emerald_velvet', sb, 6.6, FL, 3.2, 1.2, .45)
        R.box('emerald_velvet', sb, 7.3, FL + .45, 3.2, .3, .8)
        R.cyl('black_lacquer', sb, 5.5, FL, .45, .72, n=16)
        R.cyl('warm', sb, 5.5, FL + .8, .1, .2, n=8)
    for k in range(4):
        R.cyl('brass', s0 + 3 + k * 5.5, 0, CEIL_END - .6, .35, .12, n=16, r_top=.1)
        R.cyl('warm', s0 + 3 + k * 5.5, 0, CEIL_END - .7, .28, .06, n=16)


def build(coll, M):
    from penthouse_wings import fiori, desert_moon, rotunda, terrace, lift
    X = materials(M)
    P(X, 'rug_a', (.55, .38, .20), .9, sheen=.8)
    P(X, 'rug_b', (.25, .07, .05), .9, sheen=.8)
    P(X, 'rug_c', (.05, .07, .20), .9, sheen=.8)
    P(X, 'drape', (.60, .42, .20), .8, sheen=1.)
    P(X, 'burgundy_chair', (.30, .04, .05), .7, sheen=.8)
    P(X, 'bottle', (.12, .25, .10), .05)
    P(X, 'glass_shelf', (.8, .9, .9), .02)
    P(X, 'green_leather', (.04, .12, .06), .45, coat=.3)
    P(X, 'midnight_carpet', (.03, .03, .09), .95, sheen=.6)
    P(X, 'linen_throw', (.55, .45, .25), .8, sheen=.6)
    P(X, 'sheer', (.92, .92, .95), .9)
    P(X, 'moon', (1, 1, 1), .5, emit=(.9, .93, 1.0), strength=6.)
    P(X, 'starvault', (.02, .025, .08), .7)
    P(X, 'white_marble_floor', (.88, .87, .84), .08, coat=.6)
    P(X, 'travertine_wall', (.78, .70, .58), .6)
    P(X, 'onyx_wall', (.80, .58, .34), .15, coat=.5, emit=(1.0, .7, .4), strength=.4)
    P(X, 'pool_tile', (.10, .35, .45), .3)
    P(X, 'shaft', (.35, .33, .30), .8)
    P(X, 'glass_rail', (.85, .95, .95), .02)
    X['cushion'] = X['cushion_white']
    X['warm'] = X['warm_light']
    X['flowers'] = M['flower_pink']
    X['water'] = M['pool_water']
    X['glassart'] = None
    mbs = {k: MB(f'ph_{k}', [X[k]]) for k in X if k != 'glassart' and X[k] is not None}
    mbs['glassart'] = MB('GLASS_ph_art', [M['flower_red'], M['flower_yellow'], X['rug_c']])
    for k in ('rug_a', 'rug_b', 'rug_c', 'cushion'):
        mbs.setdefault(k, MB(f'ph_{k}', [X[k]]))
    helpers = {
        'FL': FL, 'CEIL_MAIN': CEIL_MAIN, 'CEIL_END': CEIL_END,
        'floor_ceiling': floor_ceiling, 'wall_lining': wall_lining, 'partition': partition,
        'chandelier': chandelier, 'plant': plant, 'blobl': blobl,
        'rug': rug, 'armchair': armchair, 'floor_lamp': floor_lamp, 'sofa': sofa,
    }
    lake_como(Room(WINGS['N'], mbs))
    fiori(Room(WINGS['S'], mbs), helpers)
    desert_moon(Room(WINGS['W'], mbs), helpers)
    rotunda(mbs, FL, TERRACE)
    terrace(mbs, TERRACE, blobl)
    dyn = lift(X, mbs, coll, LIFT, FL)
    main, shared, ends, roofs = tower.plan()
    from grounds import curve_fill
    slabs = [curve_fill('ph_slab_main', ccw([(p.x, p.y) for p in main]), [], FL - .40, X['ivory'], coll)]
    for k, q in ends.items():
        slabs.append(curve_fill(f'ph_slab_{k}', ccw([(p.x, p.y) for p in q]), [], FL - .40, X['ivory'], coll))
    out = slabs + dyn
    emit_keys = {'crystal', 'warm', 'warm_light', 'fire', 'moon', 'onyx', 'onyx_wall'}
    for k, mb in mbs.items():
        props = {}
        if k in ('water',):
            props = {'nobake': 1, 'mat': 'water'}
        elif k in ('glass_rail', 'glass_shelf', 'glassart', 'mirror', 'chrome'):
            props = {'nobake': 1, 'mat': k}
        elif k in emit_keys:
            props = {
                'emit': tuple(mb.mats[0].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value[:3]),
                'strength': float(mb.mats[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value),
                'dyn': 'always',
            }
        o = mb.build(coll, smooth=k in ('cushion_white', 'cushion', 'flowers', 'plant', 'glassart', 'cream_sofa'), sharp=50, props=props)
        if o:
            out.append(o)
    return out
