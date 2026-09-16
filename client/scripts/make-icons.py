#!/usr/bin/env python3
"""Generate the PWA icons (rounded square + dumbbell) without any imaging library.

    python3 client/scripts/make-icons.py client/public            # default accent (Tiffany green)
    python3 client/scripts/make-icons.py client/public '#F28C28'  # any hex colour
"""
import os
import struct
import sys
import zlib

DARK = (16, 17, 19)


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def png(width, height, rows):
    raw = b"".join(b"\x00" + bytes(row) for row in rows)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def make(size, path, bg):
    s = size
    r = s * 0.22  # corner radius
    bar_y0, bar_y1 = 0.455, 0.545
    bar_x0, bar_x1 = 0.22, 0.78
    # Like a real dumbbell: small plates on the outside, the big ones next to the bar's centre.
    plate_w, plate_h = 0.07, 0.24  # outer pair (x 0.30 / 0.70)
    inner_w, inner_h = 0.10, 0.38  # inner pair (x 0.40 / 0.60)
    rows = []
    for y in range(s):
        row = bytearray()
        for x in range(s):
            u, v = x / s, y / s
            px = min(max(x, r), s - r)
            py = min(max(y, r), s - r)
            if (x - px) ** 2 + (y - py) ** 2 > r * r:
                row += bytes((0, 0, 0, 0))
                continue
            color = bg
            if bar_x0 <= u <= bar_x1 and bar_y0 <= v <= bar_y1:
                color = DARK
            for cx in (0.30, 0.70):
                if abs(u - cx) <= plate_w / 2 and abs(v - 0.5) <= plate_h / 2:
                    color = DARK
            for cx in (0.40, 0.60):
                if abs(u - cx) <= inner_w / 2 and abs(v - 0.5) <= inner_h / 2:
                    color = DARK
            row += bytes(color + (255,))
        rows.append(row)
    with open(path, "wb") as f:
        f.write(png(s, s, rows))


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "client/public"
    bg = hex_to_rgb(sys.argv[2] if len(sys.argv) > 2 else "#0ABAB5")
    os.makedirs(out, exist_ok=True)
    make(512, os.path.join(out, "icon-512.png"), bg)
    make(192, os.path.join(out, "icon-192.png"), bg)
    make(180, os.path.join(out, "apple-touch-icon.png"), bg)
    print("icons written to", out, "with", sys.argv[2] if len(sys.argv) > 2 else "#0ABAB5")
