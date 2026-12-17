#!/usr/bin/env python3
"""Zero-AI-credit local sync script for Antigravity (Google AI Ultra) quota.

Run on Chee's signed-in computer via cron / launchd / Task Scheduler every 15-60 minutes.
Calls official `agy usage --json` (Antigravity CLI v1.5.22+, 0 AI tokens burned) and writes
YNWA-compatible `quota-ag.json` with 2-decimal `percent_left`, ISO UTC `resets_at`, `checked_at`.

Usage:
  python3 sync_ag_quota.py --out /path/to/2comma.github.io/data/quota-ag.json
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import subprocess
import sys
from pathlib import Path


def normalize_agy_json(raw: dict) -> dict:
    """Map `agy usage --json` output into YNWA's clean 3-field schema (2-decimal %)."""
    now_iso = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    pools: list[dict] = []

    # Handle both list-based and dict-based CLI structures gracefully
    items = raw.get("pools") or raw.get("quotas") or raw.get("models") or []
    if isinstance(items, dict):
        for k, v in items.items():
            if isinstance(v, dict):
                pct = v.get("percent_left", v.get("remaining_percent", v.get("remainingPercent", v.get("remaining"))))
                resets = v.get("resets_at", v.get("reset_at", v.get("resetTime", v.get("resetsAt"))))
                if pct is not None:
                    pools.append({
                        "id": str(k),
                        "label": str(v.get("label") or v.get("name") or k),
                        "percent_left": round(float(pct), 2),
                        "resets_at": resets,
                    })
    elif isinstance(items, list):
        for idx, v in enumerate(items):
            if not isinstance(v, dict):
                continue
            pct = v.get("percent_left", v.get("remaining_percent", v.get("remainingPercent", v.get("remaining"))))
            resets = v.get("resets_at", v.get("reset_at", v.get("resetTime", v.get("resetsAt"))))
            if pct is not None:
                pools.append({
                    "id": str(v.get("id") or f"pool_{idx}"),
                    "label": str(v.get("label") or v.get("name") or f"Pool {idx + 1}"),
                    "percent_left": round(float(pct), 2),
                    "resets_at": resets,
                })

    return {
        "label": "Antigravity (Google AI Ultra)",
        "checked_at": now_iso,
        "pools": pools,
        "raw_keys_seen": sorted(raw.keys()) if not pools else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Export official `agy usage --json` to YNWA quota-ag.json.")
    parser.add_argument("--out", required=True, help="Output path for quota-ag.json")
    parser.add_argument("--agy-bin", default="agy", help="Path to agy CLI binary (default: agy)")
    args = parser.parse_args()

    proc = subprocess.run([args.agy_bin, "usage", "--json"], capture_output=True, text=True, timeout=20)
    if proc.returncode != 0:
        print(f"error: agy usage --json failed ({proc.returncode}): {proc.stderr or proc.stdout}", file=sys.stderr)
        return proc.returncode

    raw = json.loads(proc.stdout)
    payload = normalize_agy_json(raw)
    if payload.get("raw_keys_seen") is None:
        payload.pop("raw_keys_seen", None)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    tmp.replace(out_path)
    print(f"Wrote {out_path} ({len(payload['pools'])} pools, checked_at={payload['checked_at']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
