from PIL import Image, ImageDraw
import math, os
os.makedirs(os.path.join(os.path.dirname(__file__), 'build'), exist_ok=True)
S = 512
img = Image.new('RGBA', (S, S), (20, 16, 4, 255))
d = ImageDraw.Draw(img)
d.rounded_rectangle([18, 18, S-18, S-18], 90, fill=(36, 27, 2, 255), outline=(255, 210, 31, 255), width=14)
# banan: gruby łuk
pts = []
for i in range(101):
    a = math.radians(200 - i * 2.2)
    pts.append((256 + 165 * math.cos(a), 250 + 165 * math.sin(a)))
d.line(pts, fill=(255, 210, 31, 255), width=92, joint='curve')
pts2 = [(x, y - 34) for x, y in pts]
d.line(pts2, fill=(255, 238, 140, 255), width=26, joint='curve')
d.ellipse([360, 70, 405, 125], fill=(90, 60, 20, 255))  # ogonek
# oczy robota
d.ellipse([205, 285, 245, 325], fill=(20, 16, 4, 255))
d.ellipse([275, 285, 315, 325], fill=(20, 16, 4, 255))
d.arc([215, 315, 305, 385], 15, 165, fill=(20, 16, 4, 255), width=14)
img.save(os.path.join(os.path.dirname(__file__), 'build', 'icon.png'))
img.save(os.path.join(os.path.dirname(__file__), 'build', 'icon.ico'),
         sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
print('icon OK')
