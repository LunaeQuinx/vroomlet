"""Assembles docs/ pictures from the frames rendered by tools/media.js. Needs Pillow."""
import glob
from PIL import Image, ImageDraw
M = 'test/out/media/'
def gif(prefix, out):
    fr = [Image.open(p).convert('RGB').resize((800, 400), Image.LANCZOS) for p in sorted(glob.glob(M + prefix + '*.png'))]
    pal = Image.new('RGB', (800, 400 * 24))
    for i in range(24): pal.paste(fr[int(i * (len(fr) - 1) / 23)], (0, 400 * i))
    # small bright details get lost in an averaged palette, so give them big swatches
    for i, c in enumerate(['#ff5f8f', '#4fb3ff', '#ffd84a', '#ff9a3c', '#ff3b4e']): pal.paste(c, (0, i * 400, 160, i * 400 + 400))
    pal = pal.quantize(200)
    fr = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in fr]
    fr[0].save(out, save_all=True, append_images=fr[1:], duration=50, loop=0, optimize=True)
gif('f', 'docs/vroomlet.gif')
gif('e0', 'docs/explore.gif')

def rounded(im, r):
    m = Image.new('L', (im.width * 2, im.height * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), r * 2, fill=255)
    im = im.convert('RGBA'); im.putalpha(m.resize(im.size, Image.LANCZOS)); return im
def tile(n, box):
    im = Image.open(M + f't-{n}.png').convert('RGB'); k = im.width / 800
    return im.crop([int(v * k) for v in box]).resize(((box[2] - box[0]) * 3 // 2, (box[3] - box[1]) * 3 // 2), Image.LANCZOS)
for n in ['happy', 'dizzy', 'fuel', 'battery', 'break', 'sleep', 'pickup']:
    rounded(tile(n, (240, 40, 560, 360)), 40).save(f'docs/{n}.png', optimize=True)
W = Image.new('RGBA', (1500, 330), (0, 0, 0, 0))
for i, n in enumerate(['red', 'blue', 'mint', 'pink', 'yellow']):
    W.alpha_composite(rounded(tile('c-' + n, (300, 90, 490, 300)), 36), (i * 300 + 7, 7))
W.save('docs/colours.png', optimize=True)
