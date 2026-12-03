"""Ink row-bands (y0,y1,x0,x1) of an image: where the text lines and blocks sit. usage: python tests/bands.py <img> [...]"""
import sys, os, cv2, numpy as np
for p in sys.argv[1:]:
    im = cv2.imread(p); ink = (255 - im.min(axis=2)) > 40
    rows = ink.sum(axis=1); out = []; s = None
    for y, v in enumerate(list(rows) + [0]):
        if v > 0 and s is None: s = y
        if v == 0 and s is not None:
            if y - s >= 6:
                xs = np.where(ink[s:y].any(axis=0))[0]; out.append((s, y - 1, int(xs.min()), int(xs.max())))
            s = None
    print(os.path.basename(p), ' '.join(str(o) for o in out[:14]))
