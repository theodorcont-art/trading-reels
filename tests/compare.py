"""Side-by-side sheet: reference frame (left) vs our render (right), same frame numbers.
usage: python tests/compare.py <ref_frames_dir with f00000.jpg> <our_stills_dir with f00000.png> <out.jpg> [tile=480] [pairs_per_row=2]"""
import sys, os, glob
import cv2, numpy as np
ref, ours, out = sys.argv[1], sys.argv[2], sys.argv[3]
tile = int(sys.argv[4]) if len(sys.argv) > 4 else 480
ppr = int(sys.argv[5]) if len(sys.argv) > 5 else 2
pairs = []
for p in sorted(glob.glob(os.path.join(ours, "f*.png"))):
    n = os.path.basename(p)[1:6]
    a = cv2.imread(os.path.join(ref, f"f{n}.jpg")); b = cv2.imread(p)
    if a is None or b is None: continue
    a = cv2.resize(a, (tile, tile), interpolation=cv2.INTER_AREA); b = cv2.resize(b, (tile, tile), interpolation=cv2.INTER_AREA)
    for im, lab in ((a, f"REF f{int(n)}"), (b, f"OURS f{int(n)}")):
        cv2.rectangle(im, (0, 0), (118, 20), (0, 0, 0), -1); cv2.putText(im, lab, (3, 15), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)
    pair = np.hstack([a, np.full((tile, 4, 3), 160, np.uint8), b])
    pairs.append(pair)
rows = []
for i in range(0, len(pairs), ppr):
    r = pairs[i:i + ppr]
    while len(r) < ppr: r.append(np.full_like(pairs[0], 255))
    rows.append(np.hstack([x if k == 0 else np.hstack([np.full((tile, 12, 3), 60, np.uint8), x]) for k, x in enumerate(r)]))
sheet = np.vstack([x if k == 0 else np.vstack([np.full((12, x.shape[1], 3), 60, np.uint8), x]) for k, x in enumerate(rows)])
cv2.imwrite(out, sheet, [cv2.IMWRITE_JPEG_QUALITY, 90]); print(out, sheet.shape[1], "x", sheet.shape[0], len(pairs), "pairs")
