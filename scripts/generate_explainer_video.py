"""
KudinKatsina — Broadcast-Quality Orion Motion Graphic Explainer Video Generator (.mp4)
Uses:
  - ElevenLabs Text-to-Speech API (eleven_multilingual_v2) for crisp documentary narration
  - Authentic Katsina State ADM1 + 34-LGA Borders & 430-Cell Orion Hex Matrix GeoJSON
  - Verified LEDGER_DATA numbers (SRC-01..SRC-25)
  - Pillow + NumPy 30fps anti-aliased motion graphics + bundled FFmpeg (H.264 + AAC .mp4)

Usage:
  python scripts/generate_explainer_video.py                 # 1080x1920 vertical (Reels/WhatsApp/Shorts)
  python scripts/generate_explainer_video.py --landscape     # 1920x1080 widescreen (YouTube/X/Web)
  python scripts/generate_explainer_video.py --lang ha       # Hausa narration & captions (via ElevenLabs Multilingual v2)
"""

import argparse
import json
import math
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "public" / "data"
FONT_DIR = ROOT / "scripts" / "fonts"
OUT_DIR = ROOT / "public" / "media"
TMP_DIR = ROOT / "scripts" / "_video_build"

DEFAULT_VOICE_ID = "nPczCjzI2devNBz1zQrb"  # Brian — warm, clear, authoritative documentary narrator
DEFAULT_MODEL_ID = "eleven_multilingual_v2"
FPS = 24


def load_env_key(name: str) -> str:
    val = os.environ.get(name, "").strip()
    if val:
        return val
    for env_path in (ROOT / ".env", Path.home() / ".env"):
        if env_path.exists():
            for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                if k.strip() == name and v.strip():
                    return v.strip().strip('"').strip("'")
    return ""


def load_font(size: int, bold: bool = True, mono: bool = False) -> ImageFont.FreeTypeFont:
    candidates = []
    if mono:
        candidates = [
            FONT_DIR / "IBMPlexMono-Bold.ttf",
            Path("C:/Windows/Fonts/consolab.ttf"),
            Path("C:/Windows/Fonts/consola.ttf"),
        ]
    elif bold:
        # Plus Jakarta Sans natively renders ₦ (U+20A6) crisply; Instrument Sans lacks ₦ in Pillow single-font draw
        candidates = [
            FONT_DIR / "PlusJakartaSans-Bold.ttf",
            Path("C:/Windows/Fonts/segoeuib.ttf"),
            Path("C:/Windows/Fonts/arialbd.ttf"),
        ]
    else:
        candidates = [
            FONT_DIR / "PlusJakartaSans-Bold.ttf",
            Path("C:/Windows/Fonts/segoeui.ttf"),
            Path("C:/Windows/Fonts/arial.ttf"),
        ]
    for p in candidates:
        if p.exists():
            try:
                f = ImageFont.truetype(str(p), size)
                if "PlusJakartaSans" in p.name:
                    try:
                        f.set_variation_by_axes([700 if bold else 500])
                    except Exception:
                        pass
                return f
            except Exception:
                continue
    return ImageFont.load_default()


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def ease_in_out(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if (bbox[2] - bbox[0]) > max_w and cur:
            lines.append(cur)
            cur = w
        else:
            cur = test
    if cur:
        lines.append(cur)
    return lines


def get_scenes(lang: str) -> list[dict[str, Any]]:
    if lang == "ha":
        return [
            {
                "id": "01_hook",
                "eyebrow": "KUDINKATSINA · BINCIKEN KUƊIN AL'UMMA",
                "headline": "Tiriliyan ₦2.10 A Katsina",
                "sub": "Mayu 2023 – Q3 2026 · Jiha + Ƙananan Hukumomi 34",
                "narration": (
                    "Tsakanin Mayu dubu biyu da ashirin da uku zuwa dubu biyu da ashirin da shida, "
                    "sama da Tiriliyan Naira biyu da digo daya na kudin al'umma sun shiga Jihar Katsina da kananan hukumominta talatin da hudu. "
                    "Shin kun san inda kowace Naira ta tafi? Ga KudinKatsina — shafin bincike na gaskiya."
                ),
                "source": "SRC-01 · SRC-03 · SRC-20 · SRC-21",
            },
            {
                "id": "02_naira100",
                "eyebrow": "BAYANI CIKIN SAUƘI · KAMAR ₦100",
                "headline": "Idan Tiriliyan ₦2.10 Ta Zama ₦100...",
                "sub": "Kusan ₦204,000 ga kowane ɗan jiha · ₦1.22M ga iyali mai mutum 6",
                "narration": (
                    "Don saukin fahimta, mu raba dukkan kudin kamar Naira dari kacal. "
                    "Naira arba'in ta fito daga FAAC na Gwamnatin Jiha, Naira ashirin da bakwai ta tafi kananan hukumomi talatin da hudu, "
                    "Naira ashirin da biyar tallafi da sauran kudi, Naira takwas kuma harajin cikin gida IGR."
                ),
                "source": "SRC-03 · SRC-06 · SRC-21 · SRC-25",
            },
            {
                "id": "03_map",
                "eyebrow": "TASWIRAR ƘANANAN HUKUMOMI 34",
                "headline": "₦574.16B Ga Ƙananan Hukumomi 34",
                "sub": "₦208.60B a 2025 kaɗai · Mazabu 361 · Babu rahoton kashewa na wata-wata",
                "narration": (
                    "Kananan hukumomi talatin da hudu na Katsina sun karbi Naira Biliyan dari biyar da saba'in da hudu daga Abuja — "
                    "har da Biliyan dari biyu da takwas a shekarar dubu biyu da ashirin da biyar kadai. "
                    "Amma har yanzu babu karamar hukuma ko daya da ke wallafa rahoton yadda take kashe kudin duk wata a intanet."
                ),
                "source": "SRC-07 · SRC-20 · SRC-21 · geoBoundaries",
            },
            {
                "id": "04_overheads",
                "eyebrow": "TAFIYE-TAFIYE DA GUDANARWA",
                "headline": "₦76.15B Gudanarwa · ₦1.69B Tafiye-tafiye",
                "sub": "Tafiye-tafiye ₦6.18M/rana (9M 2025) · Kasafin 2026: ₦3.00B",
                "narration": (
                    "A rahotannin kasafin kudi na BPR, gudanarwar ofisoshi ta kai Biliyan saba'in da shida a shekarar dubu biyu da ashirin da biyar. "
                    "Ofishin Gwamna ya kashe Biliyan daya da digo shida tara kan tafiye-tafiye a watanni tara — daidai da rijiyoyin sola dari da goma sha biyu ko asibitocin kauye ashirin da takwas."
                ),
                "source": "SRC-03 · SRC-22 · SRC-24",
            },
            {
                "id": "05_gap_security",
                "eyebrow": "GIBIN BAYANI (?) DA TSARO",
                "headline": "₦595.64B Gibin Bayanin Ayyuka",
                "sub": "Tsaro: ₦36.85B+ · BudgIT SFTL: 30/36 (e-Procurement 5/11)",
                "narration": (
                    "Cikin Biliyan dari tara da arba'in da takwas na manyan ayyuka, Biliyan dari uku da hamsin da biyu ne kawai ke da cikakken sunayen ayyuka — "
                    "abin da ya bar gibin bayani na Biliyan dari biyar da casa'in da biyar, tare da Biliyan talatin da shida kan tsaro da tambayoyi arba'in da daya da ke jiran amsa."
                ),
                "source": "SRC-02 · SRC-03 · SRC-09 · SRC-10",
            },
            {
                "id": "06_guide",
                "eyebrow": "YADDA ZA KA YI AMFANI DA DANDALIN",
                "headline": "Matakai 3 Masu Sauƙi A KudinKatsina",
                "sub": "1. Duba Ƙaramar Hukumarka · 2. Tambayi Gemini AI · 3. Raba Katuna 111+",
                "narration": (
                    "Yadda za ka fara cikin sauki: Na daya, duba taswirar kananan hukumomi talatin da hudu don ganin kudin yankinka. "
                    "Na biyu, tambayi Gemini AI cikin Hausa ko Turanci don samun amsoshi masu hujja. "
                    "Na uku, sauke katunan wayar da kai sama da dari da goma sha daya don rabawa a WhatsApp da X."
                ),
                "source": "www.kudinkasina.com.ng · FOI Act 2011",
            },
            {
                "id": "07_outro",
                "eyebrow": "KASHE KUƊI MAI MA'ANA DA AMANA",
                "headline": "www.kudinkasina.com.ng",
                "sub": "Hujjoji 25 · Babu Ƙage · Bincika Kowace Naira Yau",
                "narration": (
                    "Bayyana gaskiya hakkin kowane dan kasa ne. Ziyarci w w w dot kudinkasina dot com dot n g yau, "
                    "duba bayanai masu hujja, kuma ka yada domin samar da kashe kudi mai ma'ana a Jihar Katsina."
                ),
                "source": "SRC-01 – SRC-25 · Non-Partisan OSINT",
            },
        ]

    return [
        {
            "id": "01_hook",
            "eyebrow": "KUDINKATSINA · OPEN-SOURCE CIVIC OBSERVATORY",
            "headline": "₦2.10 Trillion In Katsina",
            "sub": "May 2023 – Q3 2026 · State Treasury + All 34 LGAs",
            "narration": (
                "Between May 2023 and late 2026, two point one zero trillion Naira in verified public funds "
                "entered Katsina State and its thirty-four Local Governments. "
                "Here is the simple two-minute guide to where that money went — and how you can track every Naira."
            ),
            "source": "SRC-01 · SRC-03 · SRC-20 · SRC-21",
        },
        {
            "id": "02_naira100",
            "eyebrow": "SIMPLE GUIDE · IF ₦2.10 TRILLION WERE ₦100",
            "headline": "Every ₦100 Explained Simply",
            "sub": "~₦204,000 per citizen · ~₦1.22M per family of 6",
            "narration": (
                "Imagine the entire two point one trillion Naira as just one hundred Naira. "
                "Forty Naira came from Abuja State FAAC, twenty-seven Naira went to the thirty-four Local Governments, "
                "twenty-five Naira came from grants, loans, and balances, and eight Naira came from Katsina local taxes."
            ),
            "source": "SRC-03 · SRC-06 · SRC-21 · SRC-25",
        },
        {
            "id": "03_map",
            "eyebrow": "LIVE 34-LGA HEX-MATRIX MAP",
            "headline": "₦574.16B Sent To 34 LGAs",
            "sub": "₦208.60B in FY2025 alone · 361 Wards · 0 online LGA ledgers",
            "narration": (
                "Across Katsina's thirty-four Local Governments and three hundred and sixty-one wards, "
                "five hundred and seventy-four billion Naira arrived from Federal FAAC — over two hundred and eight billion in 2025 alone. "
                "Yet zero local councils publish monthly expenditure reports online."
            ),
            "source": "SRC-07 · SRC-20 · SRC-21 · geoBoundaries",
        },
        {
            "id": "04_overheads",
            "eyebrow": "OVERHEADS & TRAVELS VS. CITIZEN IMPACT",
            "headline": "₦76.15B Overheads · ₦1.69B Travel",
            "sub": "Governor travel averaged ₦6.18M/day (9M 2025) · FY26 budget: ₦3.00B",
            "narration": (
                "Audited Budget Performance Reports show seventy-six point one five billion Naira spent on statewide overheads in 2025 — eighty-five percent execution. "
                "Governor's travel alone cost one point six nine billion Naira in nine months — equivalent to one hundred and twelve solar boreholes or twenty-eight rural clinics."
            ),
            "source": "SRC-03 · SRC-22 · SRC-24",
        },
        {
            "id": "05_gap_security",
            "eyebrow": "DISCLOSURE GAP (?) & SECURITY AUDIT",
            "headline": "₦595.64B Unitemized Capex Gap",
            "sub": "Security: ₦36.85B+ · BudgIT SFTL: 30th/36 (e-Procurement 5/11)",
            "narration": (
                "Out of nine hundred and forty-eight billion Naira in state capital actuals, only three hundred and fifty-two billion maps to twenty-six named costed projects — "
                "leaving a five hundred and ninety-five billion Naira disclosure gap, alongside thirty-six point eight five billion in security spend and forty-one open verification questions."
            ),
            "source": "SRC-02 · SRC-03 · SRC-09 · SRC-10",
        },
        {
            "id": "06_guide",
            "eyebrow": "3 SIMPLE STEPS TO USE KUDINKATSINA",
            "headline": "Follow The Money In 3 Taps",
            "sub": "1. Tap Your LGA · 2. Ask Gemini AI (HA/EN) · 3. Share 111+ Cards",
            "narration": (
                "Using KudinKatsina takes three simple steps. "
                "First, tap your Local Government on the interactive hex map to inspect monthly FAAC inflows. "
                "Second, chat with our Gemini AI assistant in Hausa or English with verified citations. "
                "Third, download and share over one hundred and eleven Did You Know puzzle cards on WhatsApp and X."
            ),
            "source": "www.kudinkasina.com.ng · FOI Act 2011",
        },
        {
            "id": "07_outro",
            "eyebrow": "SENSIBLE · RESPONSIBLE · TRANSPARENT",
            "headline": "www.kudinkasina.com.ng",
            "sub": "25 Verified Public Sources · Open Data · Right of Reply (48h)",
            "narration": (
                "Sensible, responsible public spending starts when citizens follow the facts. "
                "Visit w w w dot kudinkasina dot com dot n g today, verify every Naira, and share the truth."
            ),
            "source": "SRC-01 – SRC-25 · Non-Partisan OSINT",
        },
    ]


def synthesize_elevenlabs(text: str, out_mp3: Path, api_key: str, voice_id: str) -> None:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": text,
        "model_id": DEFAULT_MODEL_ID,
        "voice_settings": {
            "stability": 0.52,
            "similarity_boost": 0.78,
            "style": 0.25,
            "use_speaker_boost": True,
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            out_mp3.write_bytes(resp.read())
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")[:300]
        raise RuntimeError(f"ElevenLabs API HTTP {e.code}: {err_body}") from e


def probe_audio_duration(ffmpeg_exe: str, audio_path: Path) -> float:
    # Parse duration cleanly via ffmpeg stderr (works even when ffprobe isn't bundled)
    proc = subprocess.run(
        [ffmpeg_exe, "-i", str(audio_path)],
        capture_output=True,
        text=True,
    )
    for line in proc.stderr.splitlines():
        if "Duration:" in line:
            part = line.split("Duration:")[1].split(",")[0].strip()
            h, m, s = part.split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 8.0


def build_base_canvas(w: int, h: int) -> Image.Image:
    # Sleek Carbon Obsidian editorial backdrop (#090a0d) matching the live KudinKatsina dark mode
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    nx = xx / w
    ny = yy / h

    r = np.full((h, w), 9.0, dtype=np.float32)
    g = np.full((h, w), 10.0, dtype=np.float32)
    b = np.full((h, w), 13.0, dtype=np.float32)

    # Subtle neutral slate-indigo studio vignette top-right
    d1 = np.exp(-(((nx - 0.72) / 0.55) ** 2 + ((ny - 0.14) / 0.36) ** 2))
    r += d1 * 12
    g += d1 * 14
    b += d1 * 24

    # Subtle cool obsidian depth bottom-left (zero green wash in dark mode)
    d2 = np.exp(-(((nx - 0.18) / 0.48) ** 2 + ((ny - 0.88) / 0.32) ** 2))
    r += d2 * 8
    g += d2 * 10
    b += d2 * 18

    rgb = np.stack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255)], axis=-1).astype(np.uint8)
    img = Image.fromarray(rgb, mode="RGB")
    draw = ImageDraw.Draw(img)

    # Authentic Nigerian Flag Crown Hairline (Green · White · Green)
    draw.rectangle([0, 0, w // 3, 10], fill=(0, 135, 81))
    draw.rectangle([w // 3, 0, (2 * w) // 3, 10], fill=(255, 255, 255))
    draw.rectangle([(2 * w) // 3, 0, w, 10], fill=(0, 135, 81))
    return img


def load_katsina_geo() -> tuple[list[tuple[float, float]], list[dict[str, Any]]]:
    border_geo = json.loads((DATA_DIR / "katsina_state_border.geojson").read_text(encoding="utf-8"))
    hex_geo = json.loads((DATA_DIR / "katsina_hex_matrix.geojson").read_text(encoding="utf-8"))
    ring = border_geo["features"][0]["geometry"]["coordinates"][0]
    hexes = []
    for f in hex_geo["features"]:
        props = f["properties"]
        faac = float(props.get("faac_bn", 15.0))
        if faac >= 18.0:
            col = (255, 71, 126)
        elif faac >= 16.5:
            col = (16, 245, 168)
        elif faac >= 15.2:
            col = (0, 229, 255)
        else:
            col = (134, 118, 255)
        hexes.append({"coords": f["geometry"]["coordinates"][0], "color": col, "lga": props.get("lga", "")})
    return ring, hexes


def render_scene_frame(
    base: Image.Image,
    scene: dict[str, Any],
    scene_idx: int,
    total_scenes: int,
    t_norm: float,
    w: int,
    h: int,
    fonts: dict[str, ImageFont.FreeTypeFont],
    geo_ring: list[tuple[float, float]],
    geo_hexes: list[dict[str, Any]],
) -> np.ndarray:
    img = base.copy()
    draw = ImageDraw.Draw(img, "RGBA")
    is_vert = h > w
    pad = 64 if is_vert else 90

    enter = ease_out_cubic(min(1.0, t_norm * 4.2))
    slide_y = int((1.0 - enter) * 34)

    # Top brand header
    orb_x, orb_y, orb_r = pad + 26, 76, 26
    draw.ellipse([orb_x - orb_r, orb_y - orb_r, orb_x + orb_r, orb_y + orb_r], fill=(134, 118, 255, 255), outline=(0, 229, 255, 255), width=3)
    draw.ellipse([orb_x - 20, orb_y - 20, orb_x + 20, orb_y + 20], fill=(10, 10, 28, 255))
    draw.text((orb_x - 13, orb_y - 11), "K₦", font=fonts["mono_sm"], fill=(255, 255, 255, 255))
    draw.text((orb_x + 38, orb_y - 16), "KudinKatsina", font=fonts["brand"], fill=(255, 255, 255, 255))
    draw.text((orb_x + 38, orb_y + 12), "www.kudinkasina.com.ng", font=fonts["mono_xs"], fill=(0, 229, 255, 235))

    # Top-right scene pill
    pill_txt = f"0{scene_idx + 1} / 0{total_scenes}"
    pw = 112
    draw.rounded_rectangle([w - pad - pw, 56, w - pad, 96], radius=20, fill=(24, 24, 56, 230), outline=(134, 118, 255, 130), width=2)
    draw.text((w - pad - pw + 22, 65), pill_txt, font=fonts["mono_sm"], fill=(16, 245, 168, 255))

    # Eyebrow badge
    ey_y = (165 if is_vert else 142) + slide_y
    eb_bbox = draw.textbbox((0, 0), scene["eyebrow"], font=fonts["eyebrow"])
    eb_w = min(w - pad * 2, (eb_bbox[2] - eb_bbox[0]) + 40)
    draw.rounded_rectangle([pad, ey_y, pad + eb_w, ey_y + 42], radius=21, fill=(134, 118, 255, 45), outline=(0, 229, 255, 150), width=2)
    draw.text((pad + 20, ey_y + 10), scene["eyebrow"], font=fonts["eyebrow"], fill=(0, 229, 255, 255))

    # Big Kinetic Headline
    hl_y = ey_y + 66
    hl_lines = wrap_text(draw, scene["headline"], fonts["h1"], w - pad * 2)
    for line in hl_lines:
        draw.text((pad, hl_y), line, font=fonts["h1"], fill=(255, 255, 255, 255))
        hl_y += 78 if is_vert else 66

    # Subtitle
    sub_lines = wrap_text(draw, scene["sub"], fonts["sub"], w - pad * 2)
    for line in sub_lines:
        draw.text((pad, hl_y + 8), line, font=fonts["sub"], fill=(176, 184, 232, 245))
        hl_y += 38

    # =========================================================================
    # MAIN VISUAL STAGE (Custom animated Orion motion graphic per scene!)
    # =========================================================================
    stage_top = hl_y + (46 if is_vert else 30)
    stage_bot = h - (210 if is_vert else 135)
    stage_w = w - pad * 2
    stage_h = max(280, stage_bot - stage_top)

    draw.rounded_rectangle(
        [pad, stage_top, pad + stage_w, stage_bot],
        radius=34,
        fill=(17, 19, 24, 240),
        outline=(255, 255, 255, 28),
        width=2,
    )

    inner_x = pad + 44
    inner_w = stage_w - 88
    sid = scene["id"]

    if sid == "01_hook":
        # Giant animated counting odometer 0 -> ₦2,104.60B + pulsing neon rings
        prog = ease_out_cubic(min(1.0, t_norm * 1.6))
        val = 2104.60 * prog
        cx, cy = pad + stage_w // 2, stage_top + stage_h // 2 - 40
        for r_ring, alpha in [(220, 35), (175, 55), (130, 85)]:
            rr = int(r_ring + math.sin(t_norm * 6.0) * 8)
            draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(0, 229, 255, alpha), width=3)
        big_txt = f"₦{val:,.2f}B"
        bb = draw.textbbox((0, 0), big_txt, font=fonts["mega"])
        draw.text((cx - (bb[2] - bb[0]) // 2, cy - 52), big_txt, font=fonts["mega"], fill=(16, 245, 168, 255))
        lbl = "COMBINED VERIFIED PUBLIC INFLOWS (STATE + 34 LGAs)"
        lb = draw.textbbox((0, 0), lbl, font=fonts["mono_sm"])
        draw.text((cx - (lb[2] - lb[0]) // 2, cy + 54), lbl, font=fonts["mono_sm"], fill=(210, 218, 255, 240))

        # 3 Bottom Pill Cards
        cards = [("₦1,530.44B", "State Treasury", (0, 229, 255)), ("₦574.16B", "34 LGAs FAAC", (16, 245, 168)), ("25 Sources", "100% Verified", (134, 118, 255))]
        cw = (inner_w - 36) // 3
        cy_box = stage_bot - 155
        for i, (cv, cl, col) in enumerate(cards):
            bx = inner_x + i * (cw + 18)
            draw.rounded_rectangle([bx, cy_box, bx + cw, cy_box + 112], radius=20, fill=(10, 10, 26, 235), outline=(*col, 150), width=2)
            draw.text((bx + 20, cy_box + 22), cv, font=fonts["stat_md"], fill=(*col, 255))
            draw.text((bx + 20, cy_box + 66), cl, font=fonts["body_sm"], fill=(210, 218, 255, 230))

    elif sid == "02_naira100":
        # Orion Multi-Segment ₦100 Rainbow Bar + Animated Bars
        bar_y = stage_top + 64
        draw.text((inner_x, bar_y - 34), "WHERE EVERY ₦100 CAME FROM", font=fonts["mono_sm"], fill=(165, 180, 252, 230))
        segments = [
            ("Abuja State FAAC", "₦40", "₦851.77B", 0.40, (0, 229, 255)),
            ("34 Local Govts FAAC", "₦27", "₦574.16B", 0.27, (16, 245, 168)),
            ("Grants, Loans & Bal.", "₦25", "₦518.15B", 0.25, (134, 118, 255)),
            ("Katsina Taxes (IGR)", "₦8", "₦160.52B", 0.08, (255, 159, 67)),
        ]
        draw.rounded_rectangle([inner_x, bar_y, inner_x + inner_w, bar_y + 34], radius=17, fill=(10, 10, 26, 255))
        anim = ease_out_cubic(min(1.0, t_norm * 1.9))
        cur_x = inner_x + 4
        for _, _, _, frac, col in segments:
            seg_w = max(8, int((inner_w - 20) * frac * anim))
            draw.rounded_rectangle([cur_x, bar_y + 4, cur_x + seg_w, bar_y + 30], radius=13, fill=(*col, 255))
            cur_x += seg_w + 4

        row_y = bar_y + 84
        row_gap = (stage_h - 190) // 4
        for i, (lbl, n100, amt, frac, col) in enumerate(segments):
            item_p = ease_out_cubic(min(1.0, max(0.0, (t_norm - i * 0.12) * 2.4)))
            ry = row_y + i * row_gap
            draw.rounded_rectangle([inner_x, ry, inner_x + inner_w, ry + row_gap - 18], radius=22, fill=(12, 12, 30, 225), outline=(*col, 110), width=2)
            draw.ellipse([inner_x + 24, ry + 26, inner_x + 48, ry + 50], fill=(*col, 255))
            draw.text((inner_x + 66, ry + 20), lbl, font=fonts["h3"], fill=(255, 255, 255, 255))
            draw.text((inner_x + 66, ry + 58), amt, font=fonts["mono_sm"], fill=(176, 184, 232, 225))
            # Right giant ₦40 badge
            draw.text((inner_x + inner_w - 130, ry + 24), n100, font=fonts["stat_lg"], fill=(*col, 255))
            # Mini progress line
            pw_line = int((inner_w - 100) * frac * item_p)
            draw.rounded_rectangle([inner_x + 66, ry + row_gap - 36, inner_x + 66 + max(10, pw_line), ry + row_gap - 28], radius=4, fill=(*col, 220))

    elif sid == "03_map":
        # Render REAL Katsina State ADM1 border + 430 Orion glowing honeycomb hex cells!
        xs = [pt[0] for pt in geo_ring]
        ys = [pt[1] for pt in geo_ring]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)

        map_pad = 44
        avail_w = inner_w - map_pad * 2
        avail_h = stage_h - 170
        scale = min(avail_w / (max_x - min_x), avail_h / (max_y - min_y))
        ox = pad + stage_w / 2 - ((min_x + max_x) / 2) * scale
        oy = stage_top + (avail_h / 2) + 34 + ((min_y + max_y) / 2) * scale

        def proj(lng: float, lat: float) -> tuple[float, float]:
            return (ox + lng * scale, oy - lat * scale)

        # Reveal hex cells smoothly wave-by-wave!
        reveal_count = int(len(geo_hexes) * ease_out_cubic(min(1.0, t_norm * 1.75)))
        for hcell in geo_hexes[:reveal_count]:
            pts = [proj(p[0], p[1]) for p in hcell["coords"]]
            draw.polygon(pts, fill=(*hcell["color"], 190), outline=(8, 8, 22, 230))

        # Glowing Katsina State ADM1 border
        border_pts = [proj(p[0], p[1]) for p in geo_ring]
        draw.line(border_pts, fill=(134, 118, 255, 160), width=10)
        draw.line(border_pts, fill=(0, 229, 255, 255), width=4)

        # Orion Floating Hub Pills (Katsina, Daura, Funtua, Batsari)
        hubs = [
            ("Katsina", 7.60, 12.99, "₦22.4B", (255, 71, 126)),
            ("Daura", 8.32, 13.03, "₦19.8B", (0, 229, 255)),
            ("Funtua", 7.31, 11.52, "₦18.9B", (16, 245, 168)),
            ("Batsari", 7.24, 12.75, "Frontline", (255, 159, 67)),
        ]
        if t_norm > 0.25:
            for name, lng, lat, val, col in hubs:
                px, py = proj(lng, lat)
                bx, by = int(px - 78), int(py - 24)
                draw.rounded_rectangle([bx, by, bx + 168, by + 48], radius=14, fill=(8, 8, 24, 240), outline=(*col, 230), width=2)
                draw.rounded_rectangle([bx + 8, by + 10, bx + 36, by + 38], radius=8, fill=(*col, 255))
                draw.text((bx + 44, by + 6), name, font=fonts["mono_xs"], fill=(195, 205, 255, 240))
                draw.text((bx + 44, by + 23), val, font=fonts["mono_sm"], fill=(255, 255, 255, 255))

        draw.text((inner_x, stage_bot - 66), "Authentic geoBoundaries ADM1 & 34-LGA Borders · 430 Orion Hex Cells", font=fonts["mono_sm"], fill=(16, 245, 168, 240))

    elif sid == "04_overheads":
        # Animated Orion Circular Donut Rings + Emerald Transformation Box
        ring_p = ease_out_cubic(min(1.0, t_norm * 1.8))
        cx1 = inner_x + inner_w // 4
        cx2 = inner_x + (inner_w * 3) // 4
        cy_ring = stage_top + 195
        rad = 118

        for cx, pct, col, val_t, lbl_t in [
            (cx1, 84.8, (255, 159, 67), "₦76.15B", "FY25 Overheads (84.8%)"),
            (cx2, 56.3, (255, 71, 126), "₦1.688B", "9M 2025 Gov. Travel"),
        ]:
            draw.ellipse([cx - rad, cy_ring - rad, cx + rad, cy_ring + rad], outline=(255, 255, 255, 28), width=18)
            end_ang = -90 + int(360 * (pct / 100.0) * ring_p)
            draw.arc([cx - rad, cy_ring - rad, cx + rad, cy_ring + rad], start=-90, end=end_ang, fill=(*col, 255), width=18)
            vb = draw.textbbox((0, 0), val_t, font=fonts["stat_md"])
            draw.text((cx - (vb[2] - vb[0]) // 2, cy_ring - 22), val_t, font=fonts["stat_md"], fill=(255, 255, 255, 255))
            lb = draw.textbbox((0, 0), lbl_t, font=fonts["body_sm"])
            draw.text((cx - (lb[2] - lb[0]) // 2, cy_ring + rad + 22), lbl_t, font=fonts["body_sm"], fill=(*col, 255))

        # Carbon Obsidian Transformation Comparison Panel (clean glyphs + generous padding)
        box_y = cy_ring + rad + 84
        draw.rounded_rectangle([inner_x, box_y, inner_x + inner_w, stage_bot - 40], radius=24, fill=(20, 23, 31, 248), outline=(16, 245, 168, 155), width=2)
        draw.ellipse([inner_x + 28, box_y + 30, inner_x + 42, box_y + 44], fill=(16, 245, 168, 255))
        draw.text((inner_x + 54, box_y + 24), "WHAT ₦1.688B (9M TRAVEL) COULD BUILD INSTEAD:", font=fonts["mono_sm"], fill=(16, 245, 168, 255))
        eqs = [
            ("112 Solar Boreholes", "Motorized community water systems (₦15M each)", (0, 229, 255)),
            ("168 Renovated Classrooms", "Fully equipped primary school blocks (₦10M each)", (16, 245, 168)),
            ("28 Rural PHC Clinics", "Upgraded 24/7 primary health centres (₦60M each)", (134, 118, 255)),
        ]
        ey = box_y + 84
        item_h = max(92, ((stage_bot - 64) - ey) // 3)
        for title_eq, sub_eq, col_eq in eqs:
            draw.rounded_rectangle([inner_x + 26, ey, inner_x + inner_w - 26, ey + item_h - 18], radius=16, fill=(11, 13, 18, 240), outline=(*col_eq, 95), width=2)
            draw.rectangle([inner_x + 26, ey + 14, inner_x + 34, ey + item_h - 32], fill=(*col_eq, 255))
            draw.text((inner_x + 52, ey + 16), title_eq, font=fonts["h3"], fill=(255, 255, 255, 255))
            draw.text((inner_x + 52, ey + 56), sub_eq, font=fonts["body_sm"], fill=(185, 195, 218, 235))
            ey += item_h

    elif sid == "05_gap_security":
        # Proportional Capital Split + Security & BudgIT Alert Cards
        anim = ease_out_cubic(min(1.0, t_norm * 1.8))
        bar_y = stage_top + 78
        draw.text((inner_x, bar_y - 36), "STATE CAPITAL ACTUALS (₦948.38B · 2023–Q3 2026)", font=fonts["mono_sm"], fill=(176, 184, 212, 235))
        draw.rounded_rectangle([inner_x, bar_y, inner_x + inner_w, bar_y + 56], radius=18, fill=(11, 13, 18, 255))
        w_named = int(inner_w * 0.372 * anim)
        w_gap = int(inner_w * 0.628 * anim)
        draw.rounded_rectangle([inner_x + 4, bar_y + 4, inner_x + 4 + max(10, w_named), bar_y + 52], radius=14, fill=(16, 245, 168, 255))
        if w_gap > 10:
            draw.rounded_rectangle([inner_x + 8 + w_named, bar_y + 4, inner_x + 4 + w_named + w_gap, bar_y + 52], radius=14, fill=(255, 71, 126, 255))
        draw.text((inner_x, bar_y + 72), "37.2% Named Projects (₦352.74B)", font=fonts["body_sm"], fill=(16, 245, 168, 255))
        draw.text((inner_x + inner_w // 2, bar_y + 72), "62.8% Unitemized Online (₦595.64B)", font=fonts["body_sm"], fill=(255, 71, 126, 255))

        # 4 Balanced Audit Telemetry Rows filling the stage cleanly
        rows = [
            ("₦36.85B+", "Disclosed Security Spend", "KSCWC stipends, 10 APCs, 65 Hilux trucks & 700 motorcycles", (255, 71, 126)),
            ("30th / 36", "BudgIT Transparency Rank", "States Fiscal Transparency League · e-Procurement 5/11", (255, 159, 67)),
            ("41 Open ?", "FOI Verification Questions", "Documented BOQ, contractor registry & completion gaps", (0, 229, 255)),
            ("48 Hours", "Right-of-Reply Charter", "Official corrections published immediately with full citations", (16, 245, 168)),
        ]
        ry = bar_y + 132
        row_step = max(128, ((stage_bot - 36) - ry) // len(rows))
        for big, title_r, desc_r, col in rows:
            box_h = row_step - 18
            draw.rounded_rectangle([inner_x, ry, inner_x + inner_w, ry + box_h], radius=22, fill=(11, 13, 18, 240), outline=(*col, 130), width=2)
            draw.text((inner_x + 28, ry + box_h // 2 - 22), big, font=fonts["stat_md"], fill=(*col, 255))
            draw.text((inner_x + 258, ry + 24), title_r, font=fonts["h3"], fill=(255, 255, 255, 255))
            d_lines = wrap_text(draw, desc_r, fonts["body_sm"], inner_w - 284)
            for j, dl in enumerate(d_lines[:2]):
                draw.text((inner_x + 258, ry + 64 + j * 28), dl, font=fonts["body_sm"], fill=(180, 190, 212, 235))
            ry += row_step

    elif sid == "06_guide":
        # 3 Crisp Numbered Step Cards Animated Sequentially with UI Tab Pills
        steps = [
            ("01", "Inspect Your LGA Map", "Tap any of the 34 Katsina LGAs on the interactive hex map to view exact monthly Abuja FAAC inflows & 31-month trends.", "TAB: 34 LGAs & HEX MAP", (0, 229, 255)),
            ("02", "Ask Gemini AI (Hausa & EN)", "Chat naturally in Hausa or English using 24 pre-built civic prompts grounded in 25 verified public documents.", "TAB: AI CHAT (HAUSA / ENGLISH)", (134, 118, 255)),
            ("03", "Share 111+ Cards & Daily Decide", "Download crisp 1080x1350 PNG posters & INEC 2027 countdown cards to share directly to WhatsApp, X & Facebook.", "TAB: VIRAL CARDS + DAILY DECIDE", (16, 245, 168)),
        ]
        sy = stage_top + 48
        sh = (stage_h - 120) // 3
        for i, (num, title, desc, badge, col) in enumerate(steps):
            sp = ease_out_cubic(min(1.0, max(0.0, (t_norm - i * 0.18) * 2.5)))
            sx_off = int((1.0 - sp) * 60)
            y0 = sy + i * (sh + 18)
            draw.rounded_rectangle([inner_x + sx_off, y0, inner_x + inner_w + sx_off, y0 + sh], radius=24, fill=(11, 13, 18, 242), outline=(*col, 155), width=2)
            draw.rounded_rectangle([inner_x + 28 + sx_off, y0 + 34, inner_x + 96 + sx_off, y0 + 102], radius=18, fill=(*col, 255))
            draw.text((inner_x + 44 + sx_off, y0 + 50), num, font=fonts["stat_md"], fill=(9, 10, 13, 255))
            draw.text((inner_x + 120 + sx_off, y0 + 32), title, font=fonts["h3"], fill=(255, 255, 255, 255))
            d_lines = wrap_text(draw, desc, fonts["body_sm"], inner_w - 150)
            for j, dl in enumerate(d_lines[:3]):
                draw.text((inner_x + 120 + sx_off, y0 + 80 + j * 34), dl, font=fonts["body_sm"], fill=(188, 196, 218, 240))
            # Crisp bottom tab indicator pill
            bb = draw.textbbox((0, 0), badge, font=fonts["mono_xs"])
            bw = (bb[2] - bb[0]) + 28
            by = y0 + sh - 58
            draw.rounded_rectangle([inner_x + 120 + sx_off, by, inner_x + 120 + bw + sx_off, by + 34], radius=17, fill=(*col, 32), outline=(*col, 160), width=1)
            draw.text((inner_x + 134 + sx_off, by + 7), badge, font=fonts["mono_xs"], fill=(*col, 255))

    else:
        # Outro Hero URL & Civic Mission Seal
        cx, cy = pad + stage_w // 2, stage_top + stage_h // 2
        for rr, al in [(230, 45), (175, 75), (120, 120)]:
            r_dyn = int(rr + math.sin(t_norm * 5.0) * 10)
            draw.ellipse([cx - r_dyn, cy - r_dyn - 20, cx + r_dyn, cy + r_dyn - 20], outline=(16, 245, 168, al), width=3)
        url_t = "www.kudinkasina.com.ng"
        ub = draw.textbbox((0, 0), url_t, font=fonts["stat_lg"])
        draw.rounded_rectangle([cx - (ub[2] - ub[0]) // 2 - 44, cy - 64, cx + (ub[2] - ub[0]) // 2 + 44, cy + 28], radius=26, fill=(0, 135, 81, 245), outline=(16, 245, 168, 255), width=3)
        draw.text((cx - (ub[2] - ub[0]) // 2, cy - 42), url_t, font=fonts["stat_lg"], fill=(255, 255, 255, 255))
        tag_t = "SENSIBLE  ·  RESPONSIBLE  ·  TRANSPARENT"
        tb = draw.textbbox((0, 0), tag_t, font=fonts["mono_sm"])
        draw.text((cx - (tb[2] - tb[0]) // 2, cy + 68), tag_t, font=fonts["mono_sm"], fill=(0, 229, 255, 255))
        sub_t = "25 Verified Public Sources · Hausa & English AI · 48h Right of Reply"
        sb = draw.textbbox((0, 0), sub_t, font=fonts["body_sm"])
        draw.text((cx - (sb[2] - sb[0]) // 2, cy + 114), sub_t, font=fonts["body_sm"], fill=(210, 218, 255, 235))

    # Footer Source Verification Strip + Overall Timeline Progress Bar
    fy = h - (132 if is_vert else 88)
    draw.text((pad, fy), f"VERIFIED SOURCES: {scene['source']}", font=fonts["mono_xs"], fill=(16, 245, 168, 235))
    draw.text((pad, fy + 28), "Non-Partisan Public Finance Observatory · Freedom of Information Act 2011", font=fonts["mono_xs"], fill=(148, 156, 204, 210))

    # Smooth timeline bar at very bottom
    overall_p = (scene_idx + t_norm) / total_scenes
    bar_bottom_y = h - 34
    draw.rounded_rectangle([pad, bar_bottom_y, w - pad, bar_bottom_y + 10], radius=5, fill=(255, 255, 255, 25))
    draw.rounded_rectangle([pad, bar_bottom_y, pad + max(12, int((w - pad * 2) * overall_p)), bar_bottom_y + 10], radius=5, fill=(0, 229, 255, 255))

    return np.array(img)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate KudinKatsina ElevenLabs Motion Graphic Explainer (.mp4)")
    parser.add_argument("--landscape", action="store_true", help="Render 1920x1080 landscape instead of 1080x1920 vertical")
    parser.add_argument("--lang", choices=["en", "ha"], default="en", help="Narration & caption language (en or ha)")
    args = parser.parse_args()

    api_key = load_env_key("ELEVENLABS_API_KEY")
    if not api_key:
        print("ERROR: ELEVENLABS_API_KEY not found in .env or environment.", file=sys.stderr)
        sys.exit(2)

    voice_id = load_env_key("ELEVENLABS_VOICE_ID") or DEFAULT_VOICE_ID
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TMP_DIR.mkdir(parents=True, exist_ok=True)

    W, H = (1920, 1080) if args.landscape else (1080, 1920)
    scenes = get_scenes(args.lang)

    print(f"1/4 Preparing ElevenLabs voiceover ({DEFAULT_MODEL_ID}, lang={args.lang}) for {len(scenes)} scenes...", flush=True)
    audio_files: list[Path] = []
    durations: list[float] = []
    for sc in scenes:
        mp3_path = TMP_DIR / f"{sc['id']}_{args.lang}.mp3"
        if not mp3_path.exists() or mp3_path.stat().st_size < 1024:
            synthesize_elevenlabs(sc["narration"], mp3_path, api_key, voice_id)
        dur = probe_audio_duration(ffmpeg_exe, mp3_path) + 0.45  # 0.45s smooth breathing pause
        audio_files.append(mp3_path)
        durations.append(dur)
        print(f"  [OK] {sc['id']}: {dur:.2f}s", flush=True)

    # Concatenate all scene MP3s with 0.45s silence padding into one master audio track
    print("2/4 Mastering synced ElevenLabs narration audio track...")
    concat_list = TMP_DIR / "concat.txt"
    padded_wavs: list[Path] = []
    for i, (mp3, dur) in enumerate(zip(audio_files, durations)):
        wav = TMP_DIR / f"pad_{i}.wav"
        subprocess.run(
            [ffmpeg_exe, "-y", "-i", str(mp3), "-af", f"apad=whole_dur={dur:.3f}", "-ar", "44100", "-ac", "2", str(wav)],
            check=True,
            capture_output=True,
        )
        padded_wavs.append(wav)
    concat_list.write_text("\n".join(f"file '{p.as_posix()}'" for p in padded_wavs), encoding="utf-8")
    master_audio = TMP_DIR / f"master_audio_{args.lang}.m4a"
    subprocess.run(
        [ffmpeg_exe, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list), "-c:a", "aac", "-b:a", "192k", str(master_audio)],
        check=True,
        capture_output=True,
    )

    # Render frames directly into FFmpeg stdin (libx264 + yuv420p -> universal compatibility!)
    total_dur = sum(durations)
    print(f"3/4 Rendering {W}x{H} @ {FPS}fps Orion motion graphics ({total_dur:.1f}s total)...")
    base = build_base_canvas(W, H)
    geo_ring, geo_hexes = load_katsina_geo()
    fonts = {
        "brand": load_font(30, bold=True),
        "eyebrow": load_font(20, bold=True),
        "h1": load_font(62 if H > W else 54, bold=True),
        "h3": load_font(30 if H > W else 26, bold=True),
        "sub": load_font(26 if H > W else 24, bold=False),
        "body_sm": load_font(22 if H > W else 21, bold=False),
        "mega": load_font(96 if H > W else 88, bold=True, mono=True),
        "stat_lg": load_font(48 if H > W else 44, bold=True, mono=True),
        "stat_md": load_font(36 if H > W else 32, bold=True, mono=True),
        "mono_sm": load_font(21, bold=True, mono=True),
        "mono_xs": load_font(17, bold=True, mono=True),
    }

    suffix = "landscape" if args.landscape else "vertical"
    out_mp4 = OUT_DIR / f"kudinkatsina_explainer_{args.lang}_{suffix}.mp4"

    cmd = [
        ffmpeg_exe, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(master_audio),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
        str(out_mp4),
    ]
    ffmpeg_log = TMP_DIR / "ffmpeg_encode.log"
    with ffmpeg_log.open("wb") as log_fh:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=log_fh)
        assert proc.stdin is not None

        for idx, (sc, dur) in enumerate(zip(scenes, durations)):
            n_frames = max(1, int(round(dur * FPS)))
            print(f"  Rendering scene {idx + 1}/{len(scenes)} ({sc['id']}: {n_frames} frames)...", flush=True)
            for f_i in range(n_frames):
                t_norm = f_i / max(1, n_frames - 1)
                frame = render_scene_frame(base, sc, idx, len(scenes), t_norm, W, H, fonts, geo_ring, geo_hexes)
                proc.stdin.write(frame.tobytes())

        proc.stdin.close()
        ret = proc.wait()

    if ret != 0:
        err_tail = ffmpeg_log.read_text(encoding="utf-8", errors="ignore")[-600:]
        raise RuntimeError(f"FFmpeg encode failed (code {ret}):\n{err_tail}")

    size_mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"4/4 DONE! Generated broadcast-ready MP4: {out_mp4} ({size_mb:.2f} MB, {total_dur:.1f}s)", flush=True)


if __name__ == "__main__":
    main()
