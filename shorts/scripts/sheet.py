# usage: python3 scripts/sheet.py out.jpg cols img1 img2 ...  (contact sheet at half size)
import sys
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f) for f in files]
w, h = ims[0].size; w2, h2 = w // 2, h // 2
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (w2 * cols, h2 * rows), "white")
for i, im in enumerate(ims): S.paste(im.resize((w2, h2)), ((i % cols) * w2, (i // cols) * h2))
S.save(out, quality=85)
