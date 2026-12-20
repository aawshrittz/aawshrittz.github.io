# Removes a plain background from a generated character image and writes a transparent PNG.
# Green screen: keyed by colour. Plain light background: only the light area connected to the image
# edges is removed, so white highlights inside the character stay.
# Usage: python3 kingdom-v2/tools_key.py <input.png> <output.png> [scale] [green|light]
import sys
from collections import deque
from PIL import Image

def key_green(im):
    px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            greenness = g - max(r, b)
            if greenness > 90: px[x, y] = (r, g, b, 0)
            elif greenness > 40:
                t = (greenness - 40) / 50.0
                px[x, y] = (r, max(0, g - int(greenness * 0.5)), b, int(255 * (1 - t)))
    return im

def key_light(im):
    px = im.load(); w, h = im.size
    def light(p):
        r, g, b, a = p
        return min(r, g, b) > 228 and max(r, g, b) - min(r, g, b) < 26
    seen = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if light(px[x, y]): q.append((x, y)); seen[y][x] = True
    for y in range(h):
        for x in (0, w - 1):
            if not seen[y][x] and light(px[x, y]): q.append((x, y)); seen[y][x] = True
    while q:
        x, y = q.popleft()
        r, g, b, a = px[x, y]
        px[x, y] = (r, g, b, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and light(px[nx, ny]):
                seen[ny][nx] = True; q.append((nx, ny))
    return im

def key(src, dst, scale=1, mode="green"):
    im = Image.open(src).convert("RGBA")
    im = key_green(im) if mode == "green" else key_light(im)
    if scale != 1:
        im = im.resize((im.size[0] * scale, im.size[1] * scale), Image.NEAREST)
    im.save(dst)
    return im.size

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    scale = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    mode = sys.argv[4] if len(sys.argv) > 4 else "green"
    print(key(src, dst, scale, mode))
