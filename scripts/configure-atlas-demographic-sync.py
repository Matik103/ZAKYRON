#!/usr/bin/env python3
"""Store the Atlas demographic sync credentials in Supabase without printing them.

The edge function reads ATLAS_DEMOGRAPHIC_SYNC_KEY. The scheduled database job
reads the same value, and the public anon key, from Vault.
"""

from __future__ import annotations

import json
import secrets
import subprocess
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECT_REF = "knkxdzaglerpytxafmjv"
SYNC_NAME = "atlas_demographic_sync_key"
ANON_NAME = "atlas_demographic_anon_key"


def run(args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(args, cwd=ROOT, check=False, text=True, capture_output=True)


def sql(statement: str) -> str:
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".sql", delete=False) as handle:
        handle.write(statement)
        path = handle.name
    completed = run(["supabase", "db", "query", "--linked", "-f", path])
    Path(path).unlink(missing_ok=True)
    if completed.returncode != 0:
        raise SystemExit("database query failed")
    return completed.stdout


def anon_key() -> str:
    with urllib.request.urlopen(
        f"https://{PROJECT_REF}.supabase.co/functions/v1/public-config",
        timeout=30,
    ) as response:
        payload = json.load(response)
    key = payload.get("anonKey") if isinstance(payload, dict) else ""
    if not isinstance(key, str) or len(key) < 20:
        raise SystemExit("public-config did not return a usable anon key")
    return key


def vault_names() -> set[str]:
    output = sql(
        "select name from vault.decrypted_secrets "
        f"where name in ({sql_literal(SYNC_NAME)}, {sql_literal(ANON_NAME)})"
    )
    return {name for name in (SYNC_NAME, ANON_NAME) if name in output}


def vault_value(name: str) -> str:
    output = sql(f"select decrypted_secret from vault.decrypted_secrets where name = {sql_literal(name)}")
    start = output.find("{")
    end = output.rfind("}")
    if start < 0 or end < start:
        raise SystemExit(f"could not read {name}")
    payload = json.loads(output[start:end + 1])
    rows = payload.get("rows") if isinstance(payload, dict) else None
    value = rows[0].get("decrypted_secret") if isinstance(rows, list) and rows and isinstance(rows[0], dict) else ""
    if not isinstance(value, str) or len(value) < 20:
        raise SystemExit(f"could not read {name}")
    return value


def sql_literal(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def store_secret(name: str, value: str) -> None:
    statement = f"select vault.create_secret({sql_literal(value)}, {sql_literal(name)}, 'Atlas demographic sync')"
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".sql", delete=False) as handle:
        handle.write(statement)
        path = handle.name
    completed = run(["supabase", "db", "query", "--linked", "-f", path])
    Path(path).unlink(missing_ok=True)
    if completed.returncode != 0:
        raise SystemExit(f"could not store {name}")


def function_secret(value: str) -> None:
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", delete=False) as handle:
        handle.write(f"ATLAS_DEMOGRAPHIC_SYNC_KEY={value}\n")
        path = handle.name
    completed = run(["supabase", "secrets", "set", "--env-file", path, "--project-ref", PROJECT_REF])
    Path(path).unlink(missing_ok=True)
    if completed.returncode != 0:
        raise SystemExit("could not set the function sync key")


def main() -> None:
    names = vault_names()
    anon = anon_key()
    if ANON_NAME not in names:
        store_secret(ANON_NAME, anon)
    if SYNC_NAME not in names:
        store_secret(SYNC_NAME, secrets.token_urlsafe(32))
    function_secret(vault_value(SYNC_NAME))
    print("sync key stored", flush=True)


if __name__ == "__main__":
    main()
