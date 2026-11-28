"""
KudinKatsina — Automated Public OSINT Live Feed & Portal Monitor.
Fetches strictly public, sanctioned RSS feeds (Google News OSINT queries,
SolaceBase, Premium Times, Channels TV, Daily Trust) and checks public
transparency portal availability, extracting Naira/USD figures and categorizing
public finance dispatches into public/data/live_feed.json.
"""

import email.utils
import hashlib
import html
import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "public" / "data" / "live_feed.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

USER_AGENT = "KudinKatsina-OSINT-Observatory/1.0 (+https://github.com/kudinkatsina; public-finance-transparency)"

RSS_SOURCES = [
    {
        "id": "gnews-budget",
        "name": "Google News OSINT — Budgets & Contracts",
        "url": "https://news.google.com/rss/search?q=" + urllib.parse.quote('"Katsina State" (budget OR billion OR contract OR "Executive Council" OR "Dikko Radda") when:180d') + "&hl=en-NG&gl=NG&ceid=NG:en",
        "tier": "Aggregated National Media",
    },
    {
        "id": "gnews-faac-lga",
        "name": "Google News OSINT — FAAC, IGR & 34 LGAs",
        "url": "https://news.google.com/rss/search?q=" + urllib.parse.quote('"Katsina" (FAAC OR "local government" OR IGR OR "Budget Performance" OR debt OR TSA) when:180d') + "&hl=en-NG&gl=NG&ceid=NG:en",
        "tier": "Aggregated National Media",
    },
    {
        "id": "gnews-security",
        "name": "Google News OSINT — Security Spending & KSCWC",
        "url": "https://news.google.com/rss/search?q=" + urllib.parse.quote('"Katsina" ("Community Watch" OR security OR banditry OR patrol OR Hilux OR APC) "Dikko Radda" when:180d') + "&hl=en-NG&gl=NG&ceid=NG:en",
        "tier": "Aggregated National Media",
    },
    {
        "id": "gnews-solacebase",
        "name": "SolaceBase — Katsina Fiscal Audits",
        "url": "https://news.google.com/rss/search?q=" + urllib.parse.quote('site:solacebase.com Katsina (budget OR FAAC OR debt OR travel OR health OR water OR billion)') + "&hl=en-NG&gl=NG&ceid=NG:en",
        "tier": "Investigative Media",
    },
    {
        "id": "gnews-official",
        "name": "Official Katsina Portal & Press Briefings",
        "url": "https://news.google.com/rss/search?q=" + urllib.parse.quote('(site:katsinastate.gov.ng OR "Katsina State Government") (approves OR awards OR budget OR billion OR million) when:180d') + "&hl=en-NG&gl=NG&ceid=NG:en",
        "tier": "Official / Press",
    },
]

MONITORED_PORTALS = [
    {"id": "portal-kt", "name": "Katsina State Official Portal", "url": "https://katsinastate.gov.ng", "purpose": "Approved Budgets, Quarterly BPRs & DSA-DMS"},
    {"id": "portal-budgit", "name": "BudgIT Fiscal Transparency", "url": "https://budgit.org", "purpose": "State of States & SFTL Rankings"},
    {"id": "portal-solace", "name": "SolaceBase Budget Audits", "url": "https://solacebase.com", "purpose": "Independent Northern BPR Line-Item Audits"},
    {"id": "portal-faac", "name": "OurNigeria / FAAC Tracker", "url": "https://ournigeria.ng", "purpose": "Monthly State & 34-LGA FAAC Disbursements"},
    {"id": "portal-nbs", "name": "National Bureau of Statistics", "url": "https://nigerianstat.gov.ng", "purpose": "Official Subnational IGR & FAAC Datasets"},
]

AMOUNT_REGEX = re.compile(
    r"(?:₦|N|NGN|\$|USD)\s?\d[\d,]*(?:\.\d+)?\s?(?:trillion|billion|million|trn|bn|m|b)?\b",
    re.IGNORECASE,
)


def extract_amounts(text: str) -> list[str]:
    matches = AMOUNT_REGEX.findall(text)
    cleaned = []
    for m in matches:
        val = re.sub(r"\s+", " ", m.strip())
        # Keep only meaningful currency figures (with scale word or >= 4 digits)
        if re.search(r"(trillion|billion|million|trn|bn|b|m|\d,\d{3})", val, re.IGNORECASE):
            if val not in cleaned:
                cleaned.append(val)
    return cleaned[:4]


def classify_item(text: str) -> str:
    low = text.lower()
    if any(k in low for k in ["travel", "catering", "foodstuff", "lodge", "overhead", "refreshment", "official vehicle", "suv"]):
        return "Travel & Overheads"
    if any(k in low for k in ["security", "community watch", "bandit", "armoured", "armored", "hilux", "motorcycle", "vigilante", "abduct", "kidnap", "terrorist", "troops", "army", "police", "military"]):
        return "Security & Frontline"
    if any(k in low for k in ["local government", "lga", "lgas", " lgs", "361 ward", "cdp", "community development", "grassroots", "direct allocation"]):
        return "LGA & Grassroots"
    if any(k in low for k in ["faac", "federation account", "igr", "internal revenue", "debt", "tsa", "treasury single", "budget", "implementation report", "appropriation", "supplementary", "fiscal"]):
        return "FAAC, Budgets & Debt"
    if any(k in low for k in ["road", "bypass", "dualization", "water", "zobe", "hospital", "phc", "school", "tractor", "fertilizer", "solar", "contract", "approves", "awards", "releases", "fund", "programme", "project"]):
        return "Contracts & Projects"
    return "Public Finance Watch"


def parse_pub_date(raw: str | None) -> tuple[str, int]:
    if not raw:
        now = datetime.now(timezone.utc)
        return now.isoformat(), int(now.timestamp())
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        dt_utc = dt.astimezone(timezone.utc)
        return dt_utc.isoformat(), int(dt_utc.timestamp())
    except Exception:
        now = datetime.now(timezone.utc)
        return now.isoformat(), int(now.timestamp())


def clean_html(raw: str | None) -> str:
    if not raw:
        return ""
    no_tags = re.sub(r"<[^>]+>", " ", html.unescape(raw))
    return re.sub(r"\s+", " ", no_tags).strip()


def fetch_rss(source: dict[str, str]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    t0 = time.monotonic()
    items: list[dict[str, Any]] = []
    status_info = {
        "id": source["id"],
        "name": source["name"],
        "ok": False,
        "count": 0,
        "latency_ms": 0,
        "error": None,
    }
    try:
        req = urllib.request.Request(source["url"], headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=12) as resp:
            xml_bytes = resp.read()
        root = ET.fromstring(xml_bytes)
        for item in root.findall(".//item")[:18]:
            title = clean_html(item.findtext("title"))
            link = (item.findtext("link") or "").strip()
            pub_raw = item.findtext("pubDate")
            desc = clean_html(item.findtext("description"))
            source_el = item.find("source")
            publisher = clean_html(source_el.text) if source_el is not None and source_el.text else source["name"]

            if not title or not link:
                continue

            # Strip trailing " - Publisher" Google News suffix from title
            clean_title = re.sub(r"\s+-\s+[^-]+$", "", title).strip() if " - " in title else title
            combined_text = f"{clean_title} {desc}"
            low_combined = combined_text.lower()
            if "katsina-ala" in low_combined and "katsina state" not in low_combined and "radda" not in low_combined:
                continue
            if "katsina" not in low_combined and "radda" not in low_combined:
                continue

            iso_date, ts = parse_pub_date(pub_raw)
            amounts = extract_amounts(combined_text)
            uid = hashlib.sha1(f"{clean_title.lower()[:80]}|{publisher.lower()}".encode("utf-8")).hexdigest()[:12]

            items.append({
                "id": f"LIVE-{uid}",
                "title": clean_title,
                "publisher": publisher,
                "tier": source["tier"],
                "category": classify_item(combined_text),
                "amounts": amounts,
                "has_amount": len(amounts) > 0,
                "published_at": iso_date,
                "timestamp": ts,
                "url": link,
                "feed_source": source["name"],
            })

        status_info["ok"] = True
        status_info["count"] = len(items)
    except Exception as exc:
        status_info["error"] = str(exc)[:140]
    finally:
        status_info["latency_ms"] = int((time.monotonic() - t0) * 1000)

    return items, status_info


def check_portal(portal: dict[str, str]) -> dict[str, Any]:
    t0 = time.monotonic()
    res = {
        **portal,
        "status": "offline",
        "http_code": None,
        "latency_ms": 0,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        req = urllib.request.Request(portal["url"], headers={"User-Agent": USER_AGENT}, method="HEAD")
        with urllib.request.urlopen(req, timeout=8) as resp:
            res["http_code"] = resp.status
            res["status"] = "online" if 200 <= resp.status < 400 else "degraded"
    except urllib.error.HTTPError as he:
        # Some sites reject HEAD (405/403) while serving GET 200
        res["http_code"] = he.code
        res["status"] = "online" if he.code in (403, 405) else "degraded"
    except Exception:
        res["status"] = "unreachable"
    finally:
        res["latency_ms"] = int((time.monotonic() - t0) * 1000)
    return res


def main() -> None:
    all_items: list[dict[str, Any]] = []
    feed_statuses: list[dict[str, Any]] = []

    for src in RSS_SOURCES:
        found, st = fetch_rss(src)
        all_items.extend(found)
        feed_statuses.append(st)

    # Deduplicate by normalized title prefix
    seen: set[str] = set()
    deduped: list[dict[str, Any]] = []
    for item in sorted(all_items, key=lambda x: x["timestamp"], reverse=True):
        key = re.sub(r"[^a-z0-9]", "", item["title"].lower())[:52]
        if key in seen:
            continue
        seen.add(key)
        deduped.append(item)

    portals = [check_portal(p) for p in MONITORED_PORTALS]

    payload = {
        "scraped_at": datetime.now(timezone.utc).isoformat(),
        "scraper_mode": "Live Public OSINT RSS & Portal Monitor",
        "total_items": len(deduped),
        "items_with_amounts": sum(1 for i in deduped if i["has_amount"]),
        "feed_statuses": feed_statuses,
        "portals": portals,
        "items": deduped[:60],
    }

    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"OK — Scraped {len(deduped)} unique live Katsina OSINT dispatches ({payload['items_with_amounts']} with Naira/USD amounts).")
    for st in feed_statuses:
        print(f"  [{ 'OK' if st['ok'] else 'ERR' }] {st['name']}: {st['count']} items ({st['latency_ms']}ms)")


if __name__ == "__main__":
    main()
