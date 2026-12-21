"""Build the two original 360-degree masks. Requires NumPy and Pillow only."""
from pathlib import Path
import argparse
import numpy as np
from PIL import Image

W, H = 4096, 512
Y, X = np.mgrid[0:H, 0:W].astype('f')
rng = np.random.default_rng(72191)


def field(dx, dy):
    """Smooth periodic noise, with identical interpolation across the seam."""
    nx, ny = round(W / dx), round(H / dy)
    samples = rng.standard_normal((ny, nx)).astype('f')
    padded = np.concatenate((samples[:, -3:], samples, samples[:, :3]), axis=1)
    return np.asarray(Image.fromarray(padded).resize((W, H), Image.Resampling.BICUBIC,
                      box=(3, 0, nx + 3, ny)))


def clamp(x):
    return np.clip(x, 0, 1)


def ramp(x):
    v = clamp(x)
    return v * v * (3 - 2 * v)


def puffs(groups, *, tower=False):
    # Sculpt overlapping rounded volumes. Each group has a broad foundation
    # and several receding layers of progressively smaller lobes.
    alpha, light = np.zeros_like(X), np.zeros_like(X)
    warp_x = X + 3.7*field(24, 17) + 1.4*field(9, 6) + .55*field(3, 3)
    warp_y = Y + 3.1*field(23, 17) + 1.6*field(8, 6) + .65*field(3, 3)
    grain = .026*field(4, 4) + .045*field(12, 10)
    for cx, cy, width, height in groups:
        side = 1 if cx < 2210 else -1
        lobes = [(cx, cy, width, height*.24, .08)]
        for u in rng.uniform(-.93, .93, 14):
            size = (.36 + .64*(1 - abs(u))) * height * rng.uniform(.28, .55)
            lobes.append((cx + u*width, cy + .57*size, 1.4*size, size, .17))
        if tower:
            # Offset the taller head and leave air underneath its stepped shoulders.
            lobes += [(cx-36, cy+38, 34, 32, .24), (cx+13, cy+64, 46, 50, .29),
                      (cx+76, cy+36, 31, 32, .30), (cx+1, cy+23, 55, 33, .35)]
        for x, y, a, b, z in lobes[1:].copy():
            for angle in rng.uniform(-.27, 3.48, 13):
                r = b*rng.uniform(.17, .45)
                u = x + a*.86*np.cos(angle)
                v = y + b*.82*np.sin(angle)
                lobes.append((u, v, r*1.22, r, z+rng.uniform(-.06,.13)))
                for phi in rng.uniform(0, np.pi, 3):
                    s = r*rng.uniform(.24,.55)
                    lobes.append((u + r*np.cos(phi), v + r*.76*np.sin(phi), s*1.32, s, z+.08))
        for x, y, a, b, z in sorted(lobes, key=lambda item: item[-1]):
            if b < 1:
                continue
            ix = np.arange(int(x-a-20), int(x+a+21)) % W
            iy = np.arange(max(0,int(y-b-18)), min(H,int(y+b+19)))
            region = np.ix_(iy, ix)
            u = ((warp_x[region] - x + W/2) % W - W/2) / a
            v = (warp_y[region] - y) / b
            r = np.sqrt(u*u + v*v)
            mask = ramp(.5 + (1-r)*min(a,b)/4.7)
            exposure = .42 + .31*v + .17*u*side + .19*(warp_y[region]-cy)/height
            lit = clamp(exposure + grain[region] + .08*r)
            weight = mask * (1 - alpha[region]*.58)
            light[region] += weight * (lit-light[region])
            alpha[region] += (1-alpha[region])*mask
    return alpha, light


def masks(out):
    # Positions are in angular texels. Leave windows for sunlight and the tower.
    groups = [(i, rng.uniform(98, 214), rng.uniform(90, 223), rng.uniform(34, 104))
              for i in range(30, W, 255) if not 1570 < i < 2630]
    low, light = puffs(groups + [(1560,144,168,80), (1730,180,125,88),
        (1812,103,110,37), (2102,100,64,29), (2440,159,126,79),
        (2560,182,112,85), (2620,209,127,70), (2442,270,71,25)])
    tower, relief = puffs([(1994,177,111,92)], tower=True)
    # A broken, translucent lower shelf keeps the warm sky visible below.
    underside = 148 + 6*np.sin(X/23) + 4*np.sin(X/9 + Y/16)
    tower *= ramp((Y-underside)/48) * (.78 + .20*ramp((Y-175)/70))
    low *= ramp((Y-41)/58)
    # Broad high cloud is always present. The extra fibres have full range
    # here. Their only intensity reduction is in the runtime material.
    height = Y + 8*field(167,102) + 2.6*field(49,23)
    veil = ramp((field(186,23)*.47 + field(67,6)*.21 + field(25,3)*.1 - .07))
    veil *= ramp((height-175)/137)*ramp((500-height)/88)
    plumes = np.zeros_like(X)
    for center in range(265, W, 514):
        region = slice(max(0, center-255), min(W,center+255))
        s = (X[:,region]-center)/225
        arc = height[:,region]-311-52*s+26*np.sin(2.86*s)
        for _ in range(27):
            u = rng.uniform(-.62,.62)
            v = rng.normal(0,16)*(1.22+.67*s)
            plumes[:,region] += ramp((1.1-abs(s))/.22)*.6*np.exp(-((s-u)/rng.uniform(.15,.45))**2-((arc-v)/rng.uniform(2,7))**2)
    plumes = (1-np.exp(-plumes))*clamp(.75 + .24*field(62,6))
    for name, layers in [('banks',(low,light,veil)),('accents',(tower,relief,plumes))]:
        pixels = np.stack(layers, axis=2)[::-1]
        Image.fromarray(np.rint(255*clamp(pixels)).astype('uint8')).save(out / (name+'.png'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parent)
    directory = parser.parse_args().out
    directory.mkdir(parents=True,exist_ok=True)
    masks(directory)
