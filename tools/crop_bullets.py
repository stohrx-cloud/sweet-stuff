# Crops round menu bullets from Pexels originals. (cx, cy, zoom) are fractions of the centred square.
import sys
from PIL import Image, ImageDraw
J = {
 'f-moose':  ('22809606', .45, .45, .5),
 'f-cpbw':   ('14132776', .45, .58, .55),
 'f-cnc':    ('5060452', .5, .5, .6),
 'f-mint':   ('29851684', .58, .52, .55),
 'f-straw':  ('7518550', .42, .55, .55),
 'f-pist':   ('8713080', .5, .5, .55),
 'f-dbc':    ('22484697', .5, .62, .6),
 'f-van':    ('5350483', .5, .62, .55),
 't-poutine':('15838896', .5, .45, .8),
 't-fries':  ('8272622', .5, .5, .75),
 't-patty':  ('27556962', .5, .5, .8),
 't-sandwich':('5040411', .32, .55, .6),
 't-cocoa':  ('29325671', .55, .42, .6),
}
prev = Image.new('RGB', (len(J)*160, 180), (255,230,236)); d = ImageDraw.Draw(prev)
for i,(k,(pid,cx,cy,z)) in enumerate(J.items()):
    im = Image.open(f'assets/orig/pexels/{pid}.jpg').convert('RGB'); w,h = im.size; m = min(w,h)
    ox, oy = (w-m)/2, (h-m)/2; s = m*z
    x0 = max(0, min(w-s, ox + cx*m - s/2)); y0 = max(0, min(h-s, oy + cy*m - s/2))
    c = im.crop((int(x0), int(y0), int(x0+s), int(y0+s)))
    c.resize((180,180), Image.LANCZOS).save(f'assets/c/{k}-180.webp', quality=84, method=6)
    t = c.resize((150,150), Image.LANCZOS); mk = Image.new('L',(150,150),0); ImageDraw.Draw(mk).ellipse((0,0,149,149), fill=255)
    prev.paste(t, (i*160+5, 5), mk); d.text((i*160+8,160), k, fill=(152,0,10))
prev.save(sys.argv[1])
