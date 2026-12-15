#!/usr/bin/env python3
"""Load public World Bank country references into the linked ZAKYRON database.

The script reads the public Indicators API and writes SQL for supabase db query.
It does not print credentials. Run from the repository root after migration
20261215000200 is applied:

  python3 scripts/load-atlas-demographics.py
"""

from __future__ import annotations

import json
import re
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDICATORS = {
    "SP.POP.TOTL": ("people", "Population, total"),
    "SP.DYN.CBRT.IN": ("per 1,000 people", "Birth rate, crude"),
    "SP.DYN.CDRT.IN": ("per 1,000 people", "Death rate, crude"),
}


def fetch(url: str) -> list:
    with urllib.request.urlopen(url, timeout=120) as response:
        payload = json.load(response)
    if not isinstance(payload, list) or len(payload) < 2 or not isinstance(payload[1], list):
        raise SystemExit(f"World Bank response was not a series: {url}")
    return payload


def sql_text(value: str | None) -> str:
    if value is None:
        return "null"
    return "'" + value.replace("'", "''") + "'"


def sql_number(value: float | None) -> str:
    if value is None:
        return "null"
    return repr(value)


def parse_coord(value: object) -> float | None:
    try:
        number = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    return number


def countries() -> dict[str, dict]:
    payload = fetch("https://api.worldbank.org/v2/country?format=json&per_page=400")
    selected: dict[str, dict] = {}
    for row in payload[1]:
        code = str(row.get("id") or "")
        iso2 = str(row.get("iso2Code") or "")
        region = row.get("region") or {}
        if region.get("id") == "NA" or not re.fullmatch(r"[A-Z]{3}", code) or len(iso2) != 2:
            continue
        latitude = parse_coord(row.get("latitude"))
        longitude = parse_coord(row.get("longitude"))
        if latitude is None or not -90 <= latitude <= 90:
            latitude = None
        if longitude is None or not -180 <= longitude <= 180:
            longitude = None
        selected[code] = {
            "name": str(row.get("name") or code),
            "region": str(region.get("value") or ""),
            "latitude": latitude,
            "longitude": longitude,
        }
    return selected


def observations(country_codes: set[str]) -> tuple[list[tuple], str | None]:
    rows: list[tuple] = []
    updated: list[str] = []
    for code, (unit, label) in INDICATORS.items():
        page = 1
        pages = 1
        while page <= pages:
            payload = fetch(
                "https://api.worldbank.org/v2/country/all/indicator/"
                f"{code}?format=json&source=2&date=1990:2025&per_page=10000&page={page}"
            )
            meta = payload[0] or {}
            pages = int(meta.get("pages") or 1)
            if meta.get("lastupdated"):
                updated.append(str(meta["lastupdated"]))
            for item in payload[1]:
                iso = str(item.get("countryiso3code") or "")
                if iso not in country_codes or item.get("value") is None:
                    continue
                year_text = str(item.get("date") or "")
                if not re.fullmatch(r"\d{4}", year_text):
                    continue
                year = int(year_text)
                if year < 1990 or year > 2025:
                    continue
                value = float(item["value"])
                rows.append((iso, code, year, value, unit, label))
            page += 1
    return rows, max(updated) if updated else None


def run_sql(statement: str) -> None:
    completed = subprocess.run(
        ["supabase", "db", "query", "--linked", statement],
        cwd=ROOT,
        check=False,
        text=True,
        capture_output=True,
    )
    if completed.returncode != 0:
        message = (completed.stderr or completed.stdout or "database query failed").strip()
        raise SystemExit(message[-500:])


def save_names(catalog: dict[str, dict]) -> None:
    """Make every country searchable before the slower observation copy finishes."""
    state_rows = [
        (code, info["name"], info["region"], info["latitude"], info["longitude"])
        for code, info in catalog.items()
    ]
    for start in range(0, len(state_rows), 200):
        chunk = state_rows[start:start + 200]
        values = ",\n".join(
            f"({sql_text(code)}, timestamptz 'epoch', 0, {sql_text(name)}, {sql_text(region)}, "
            f"{sql_number(latitude)}, {sql_number(longitude)})"
            for code, name, region, latitude, longitude in chunk
        )
        run_sql(
            "insert into public.atlas_demographic_sync_state "
            "(country_code, fetched_at, observation_count, country_name, region_name, latitude, longitude) "
            f"values {values} "
            "on conflict (country_code) do update set "
            "country_name = excluded.country_name, region_name = excluded.region_name, "
            "latitude = excluded.latitude, longitude = excluded.longitude"
        )
    print(f"names {len(catalog)}", flush=True)


def main() -> None:
    catalog = countries()
    if len(catalog) < 150:
        raise SystemExit(f"Expected the World Bank country list, received {len(catalog)}")
    save_names(catalog)
    rows, updated = observations(set(catalog))
    print(f"countries {len(catalog)} observations {len(rows)}", flush=True)
    retrieved = "now()"
    provider_date = sql_text(updated)
    for start in range(0, len(rows), 400):
        chunk = rows[start:start + 400]
        values = ",\n".join(
            f"({sql_text(iso)}, {sql_text(code)}, {year}, {sql_number(value)}, 'World Bank', "
            f"'World Development Indicators', {sql_text(unit)}, {sql_text(label)}, {provider_date}, {retrieved})"
            for iso, code, year, value, unit, label in chunk
        )
        run_sql(
            "insert into public.atlas_demographic_observations "
            "(country_code, indicator_code, period_year, value, provider, dataset, unit, indicator_label, provider_updated_at, retrieved_at) "
            f"values {values} "
            "on conflict (country_code, indicator_code, period_year) do update set "
            "value = excluded.value, provider_updated_at = excluded.provider_updated_at, "
            "retrieved_at = excluded.retrieved_at, unit = excluded.unit, indicator_label = excluded.indicator_label"
        )
        print(f"observations {start + len(chunk)}", flush=True)
    counts: dict[str, int] = {}
    for iso, *_rest in rows:
        counts[iso] = counts.get(iso, 0) + 1
    state_rows = []
    for code, info in catalog.items():
        state_rows.append((
            code, info["name"], info["region"], info["latitude"], info["longitude"], counts.get(code, 0),
        ))
    for start in range(0, len(state_rows), 200):
        chunk = state_rows[start:start + 200]
        values = ",\n".join(
            f"({sql_text(code)}, now(), {provider_date}, {count}, {sql_text(name)}, {sql_text(region)}, "
            f"{sql_number(latitude)}, {sql_number(longitude)})"
            for code, name, region, latitude, longitude, count in chunk
        )
        run_sql(
            "insert into public.atlas_demographic_sync_state "
            "(country_code, fetched_at, provider_updated_at, observation_count, country_name, region_name, latitude, longitude) "
            f"values {values} "
            "on conflict (country_code) do update set "
            "fetched_at = excluded.fetched_at, provider_updated_at = excluded.provider_updated_at, "
            "observation_count = excluded.observation_count, country_name = excluded.country_name, "
            "region_name = excluded.region_name, latitude = excluded.latitude, longitude = excluded.longitude"
        )
    print("catalog saved", flush=True)


if __name__ == "__main__":
    main()
