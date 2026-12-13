# PNGs from raster-faces.mjs -> assets/d/s-<id>.webp (the Twin Scoops characters). Run from the repo root: python -P tools/faces_webp.py
import glob, os
from PIL import Image
for f in sorted(glob.glob('tools/png/s-*.png')):
    im = Image.open(f).convert('RGBA')
    out = 'assets/d/' + os.path.basename(f)[:-4] + '.webp'
    im.save(out, quality=88, method=6)
    print(out, im.size, os.path.getsize(out))
