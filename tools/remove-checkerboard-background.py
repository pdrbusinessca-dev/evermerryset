import sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
src = sys.argv[1]
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
H, W, _ = a.shape
mn, mx, lum = a.min(-1), a.max(-1), a.mean(-1)
BG = 247.0
cand = ((mx - mn) <= 8) & (mn >= 226)
# Seal hairline breaks in the letter outlines so the fill can't leak into letters.
barrier = ndi.binary_dilation(~cand, iterations=2)
core = cand & ~barrier
lab, n = ndi.label(core, structure=[[0,1,0],[1,1,1],[0,1,0]])
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
idx = np.arange(1, n + 1)
size = ndi.sum(np.ones_like(lum), lab, idx)
mean = ndi.mean(lum, lab, idx)
# Checkerboard = alternating ~236/~250 squares; letter fill is a smooth ~250.
darkfrac = ndi.mean((lum < 243).astype(np.float32), lab, idx)
bg_ids = set(border)
decisions = []
for i, s_, m, df in zip(idx, size, mean, darkfrac):
    if i in border or s_ < 6: continue
    is_bg = df >= 0.08
    if is_bg: bg_ids.add(i)
    decisions.append((int(s_), round(float(m),1), round(float(df),2), "BG" if is_bg else "keep"))
B = np.isin(lab, list(bg_ids))
# Grow back to the true outline edge (only 3px, so a sealed gap can't re-open into a letter).
B = ndi.binary_dilation(B, iterations=3, mask=cand)
# Second pass: tiny counters (e.g. inside the small "A"s) vanish under the seal. A leftover
# light region is background only if it has checkerboard squares AND is ringed by dark outline.
rem = cand & ~B
lab2, n2 = ndi.label(rem, structure=[[0,1,0],[1,1,1],[0,1,0]])
extra = []
for i, sl in enumerate(ndi.find_objects(lab2), start=1):
    if sl is None: continue
    ys = slice(max(0, sl[0].start - 3), sl[0].stop + 3); xs = slice(max(0, sl[1].start - 3), sl[1].stop + 3)
    comp = lab2[ys, xs] == i
    size_ = int(comp.sum())
    if size_ < 4 or size_ > 600: continue
    L = lum[ys, xs]
    if (L[comp] < 243).mean() < 0.15: continue
    ring = ndi.binary_dilation(comp, iterations=2) & ~comp
    if L[ring].mean() < 170:
        extra.append(i)
B0 = B.copy()
B |= np.isin(lab2, extra)
# Third pass: tiny light specks left where an outline meets the background.
specks = []
for i, sl in enumerate(ndi.find_objects(lab2), start=1):
    if sl is None or i in extra: continue
    ys = slice(max(0, sl[0].start - 3), sl[0].stop + 3); xs = slice(max(0, sl[1].start - 3), sl[1].stop + 3)
    comp = lab2[ys, xs] == i
    if comp.sum() > 80: continue
    ring = ndi.binary_dilation(comp, iterations=2) & ~comp
    if (ring & B0[ys, xs]).any():
        specks.append(i)
B |= np.isin(lab2, specks)
print("specks removed", len(specks))
print("second pass removed", len(extra), "enclosed counters")
# soft edge: pixels within 3px of background get alpha from distance to the bg colour
near = ndi.binary_dilation(B, iterations=3) & ~B
d = np.abs(a - BG).max(-1)
alpha = np.ones((H, W), np.float32)
alpha[B] = 0
alpha[near] = np.clip(d[near] / 120.0, 0, 1)
# decontaminate edge colour from the white background
al = alpha[..., None]
rgb = np.where(al > 0.01, (a - (1 - al) * BG) / np.maximum(al, 1e-3), 0)
rgb = np.clip(rgb, 0, 255)
out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
img = Image.fromarray(out, "RGBA")
bbox = img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
pad = 12
bbox = (max(0, bbox[0]-pad), max(0, bbox[1]-pad), min(W, bbox[2]+pad), min(H, bbox[3]+pad))
img = img.crop(bbox)
img.save(sys.argv[2], optimize=True)
print("enclosed decisions (size, mean, std):", sorted(decisions, reverse=True)[:30])
print("bbox", bbox, "->", img.size)
