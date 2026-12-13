# PNGs from raster-faces.mjs -> assets/d: s-<id>.webp (Twin Scoops characters, 400px) and l-<id>.webp (stackable layers, 256px).
# Run from the repo root: python -P tools/faces_webp.py
import glob, os
from PIL import Image
for f in sorted(glob.glob('tools/png/s-*.png') + glob.glob('tools/png/l-*.png')):
    im = Image.open(f).convert('RGBA')
    name = os.path.basename(f)[:-4]
    if name.startswith('l-'): im = im.resize((256, 256), Image.LANCZOS)
    out = 'assets/d/' + name + '.webp'
    im.save(out, quality=88, method=6)
    print(out, im.size, os.path.getsize(out))
