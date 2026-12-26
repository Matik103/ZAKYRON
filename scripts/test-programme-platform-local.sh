#!/usr/bin/env bash
# Disposable local verification for the programme platform.
# Never points at the production project knkxdzaglerpytxafmjv.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if supabase status -o json 2>/dev/null | grep -q 'knkxdzaglerpytxafmjv'; then
  echo "Refusing to run programme-platform tests against the production project." >&2
  exit 1
fi

run_sql() {
  local file="$1"
  if command -v psql >/dev/null 2>&1; then
    psql "$(supabase status -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["DB_URL"])')" -v ON_ERROR_STOP=1 -f "$file"
  else
    local project
    project="$(python3 -c 'import pathlib,sys; print(next(line.split("=",1)[1].strip().strip("\"") for line in pathlib.Path(sys.argv[1]).read_text().splitlines() if line.startswith("project_id")))' "$root/supabase/config.toml")"
    docker exec -i "supabase_db_${project}" psql -U postgres -d postgres -v ON_ERROR_STOP=1 < "$file"
  fi
}

echo "Running programme platform contract checks..."
run_sql supabase/tests/programme_platform_contract.sql

echo "Running programme platform role-based RLS tests..."
run_sql supabase/tests/programme_platform_rls.sql

echo "Running admin staff role-based RLS tests..."
run_sql supabase/tests/admin_staff_rls.sql

echo "Running Legacy and Continuity role-based RLS tests..."
run_sql supabase/tests/legacy_continuity_rls.sql

echo "Programme platform database checks passed."
