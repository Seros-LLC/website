#!/usr/bin/env python3
"""Build the Seros icon from the hero ASCII temple look.

Outputs:
  assets/favicon.svg             animated SVG (CSS light sweep over the temple)
  assets/apple-touch-icon.png    180x180 opaque tile
  assets/icon-192.png            192x192
  assets/icon-512.png            512x512
  favicon.ico                    16, 32 and 48 px

The animated SVG is hand-readable and self-contained (no scripts, no fonts, no
network). Static PNG/ICO frames are rendered with headless Chromium so the
fallbacks match the SVG at small sizes. Run from anywhere:

    python3 tools/build-icons.py [--svg-only]
"""
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = pathlib.Path.home() / ".cache/ms-playwright/chromium-1248/chrome-linux64/chrome"

# Six columns, evenly spaced inside the 64x64 tile.
COLUMNS = ["13", "20.6", "28.2", "35.8", "43.4", "51"]
COL_DELAYS = [0.30, 0.40, 0.50, 0.60, 0.70, 0.80]


def temple_geometry():
    """Shared vector shapes: ASCII temple with pediment, six columns and steps."""
    cols = "\n".join(f'    <use href="#col" xlink:href="#col" x="{x}" y="0"/>' for x in COLUMNS)
    hatches = " ".join(f"M{x} 24 V11" for x in range(12, 53, 4))
    wave = "M7 59.5 " + " ".join(["q1.56 -1.8 3.125 0 t3.125 0"] * 8)
    return f'''  <defs>
    <clipPath id="roof-clip"><path d="M8.5 25 L32 10 L55.5 25 Z"/></clipPath>
    <g id="roof">
      <path d="M8.5 25 L32 10 L55.5 25 Z" fill="none" stroke-width="2.1"/>
      <path d="{hatches}" clip-path="url(#roof-clip)" fill="none" stroke-width=".8" stroke-opacity=".45"/>
    </g>
    <g id="col">
      <path d="M-3.5 32.5 V30.5 H3.5 V32.5" fill="none" stroke-width="1.9"/>
      <path d="M-1.4 33 V44 M1.4 33 V44" fill="none" stroke-width="1.9"/>
      <path d="M0 33.5 V43.8" fill="none" stroke-width=".7" stroke-opacity=".35"/>
      <path d="M-3.5 44.5 V47 H3.5 V44.5" fill="none" stroke-width="1.9"/>
    </g>
    <g id="steps">
      <path d="M9 48.5 V50.5 H55 V48.5" fill="none" stroke-width="1.9"/>
      <path d="M8 51.5 V53.2 H56 V51.5" fill="none" stroke-width="1.9"/>
      <path d="M7 54.2 V56 H57 V54.2" fill="none" stroke-width="1.9"/>
    </g>
    <path id="wave" d="{wave}" fill="none" stroke="#845a1b" stroke-width="1.9"/>
  </defs>
  <g stroke="#14223b">
    <use href="#roof" xlink:href="#roof"/>
    <rect x="8.5" y="25.5" width="47" height="3" fill="none" stroke-width="1.9"/>
{cols}
    <use href="#steps" xlink:href="#steps"/>
  </g>
  <use href="#wave" xlink:href="#wave"/>'''


def animated_svg():
    lit_cols = "\n".join(
        f'    <use href="#col" xlink:href="#col" x="{x}" y="0" class="lit" style="animation-delay:{d:.2f}s"/>'
        for x, d in zip(COLUMNS, COL_DELAYS)
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Seros: animated ASCII temple">
  <style>
    .lit{{opacity:0;stroke:#845a1b;animation:sweep 3.6s ease-in-out infinite}}
    .spark{{opacity:.75;stroke:#845a1b;animation:twinkle 3.6s ease-in-out infinite}}
    @keyframes sweep{{0%,100%{{opacity:0}}8%,24%{{opacity:.95}}40%{{opacity:0}}}}
    @keyframes twinkle{{0%,100%{{opacity:.25}}50%{{opacity:1}}}}
    @media (prefers-reduced-motion:reduce){{.lit{{animation:none;opacity:0}}.spark{{animation:none;opacity:.75}}}}
  </style>
  <rect width="64" height="64" rx="14" fill="#f4f0e6"/>
{temple_geometry()}
  <g stroke="#845a1b">
    <use href="#roof" xlink:href="#roof" class="lit" style="animation-delay:0.15s"/>
    <rect x="8.5" y="25.5" width="47" height="3" fill="none" stroke-width="1.9" class="lit" style="animation-delay:0.25s"/>
{lit_cols}
    <use href="#steps" xlink:href="#steps" class="lit" style="animation-delay:0.90s"/>
  </g>
  <g fill="none" stroke-width="1.5">
    <path class="spark" d="M50 13.4 V16.6 M48.4 15 H51.6" style="animation-delay:0.10s"/>
    <path class="spark" d="M14.5 13.5 V15.5 M13.5 14.5 H15.5" style="animation-delay:1.20s"/>
    <path class="spark" d="M57.5 37 V39 M56.5 38 H58.5" style="animation-delay:2.10s"/>
  </g>
</svg>
'''


def static_svg(opaque=False):
    rx = '0' if opaque else '14'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="{rx}" fill="#f4f0e6"/>
{temple_geometry()}
  <g stroke="#845a1b" fill="none" stroke-width="1.5" opacity=".75">
    <path d="M50 13.4 V16.6 M48.4 15 H51.6"/>
    <path d="M14.5 13.5 V15.5 M13.5 14.5 H15.5"/>
    <path d="M57.5 37 V39 M56.5 38 H58.5"/>
  </g>
</svg>
'''


def render_png(svg_text, size, out_path, transparent=False):
    if not CHROME.exists():
        raise SystemExit(f"Chromium not found at {CHROME}")
    with tempfile.TemporaryDirectory() as tmp:
        svg_file = pathlib.Path(tmp) / "icon.svg"
        svg_text = svg_text.replace('width="64" height="64"', f'width="{size}" height="{size}"')
        svg_file.write_text(svg_text)
        cmd = [
            str(CHROME), "--headless=new", "--no-sandbox", "--disable-gpu",
            "--hide-scrollbars", f"--window-size={size},{size}",
            "--default-background-color=00000000", f"--screenshot={out_path}",
            svg_file.as_uri(),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    svg_only = "--svg-only" in sys.argv
    (ROOT / "assets/favicon.svg").write_text(animated_svg())
    print("wrote assets/favicon.svg")
    if svg_only:
        return

    from PIL import Image

    rounded = static_svg(opaque=False)
    square = static_svg(opaque=True)

    for size, name, svg, opaque in [
        (180, "assets/apple-touch-icon.png", square, True),
        (192, "assets/icon-192.png", rounded, False),
        (512, "assets/icon-512.png", rounded, False),
    ]:
        out = ROOT / name
        render_png(svg, size, out)
        print(f"wrote {name}")

    with tempfile.TemporaryDirectory() as tmp:
        frames = []
        for s in (48, 32, 16):
            p = pathlib.Path(tmp) / f"f{s}.png"
            render_png(rounded, s, p)
            frames.append(Image.open(p).convert("RGBA"))
        frames[0].save(
            ROOT / "favicon.ico", format="ICO",
            sizes=[(16, 16), (32, 32), (48, 48)],
            append_images=frames[1:],
        )
        print("wrote favicon.ico")


if __name__ == "__main__":
    main()
