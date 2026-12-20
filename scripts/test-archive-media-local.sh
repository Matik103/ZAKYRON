#!/usr/bin/env bash
# Disposable local verification for private archive media.
# Never points at the production project knkxdzaglerpytxafmjv.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
workdir="${SUPABASE_WORKDIR:-$root}"

if supabase --workdir "$workdir" status -o json 2>/dev/null | grep -q 'knkxdzaglerpytxafmjv'; then
  echo "Refusing to run media tests against the production project." >&2
  exit 1
fi

run_sql() {
  local file="$1"
  if command -v psql >/dev/null 2>&1; then
    psql "$(supabase --workdir "$workdir" status -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["DB_URL"])')" -v ON_ERROR_STOP=1 -f "$file"
  else
    local project
    project="$(python3 -c 'import pathlib,sys; print(next(line.split("=",1)[1].strip().strip("\"") for line in pathlib.Path(sys.argv[1]).read_text().splitlines() if line.startswith("project_id")))' "$workdir/supabase/config.toml")"
    docker exec -i "supabase_db_${project}" psql -U postgres -d postgres -v ON_ERROR_STOP=1 < "$file"
  fi
}

echo "Resetting the local disposable database and applying repository migrations..."
supabase --workdir "$workdir" db reset --yes

echo "Running owner-isolation RLS tests..."
run_sql supabase/tests/rls_owner_isolation.sql

echo "Running Atlas security tests..."
run_sql supabase/tests/atlas_security.sql

echo "Running Atlas review-flow tests..."
run_sql supabase/tests/atlas_review_flow.sql

echo "Running archive media security tests..."
run_sql supabase/tests/archive_media_security.sql

echo "Re-applying migrations to confirm the media lifecycle migration is repeatable..."
supabase --workdir "$workdir" migration up --include-all

echo "Running Storage API checks against the local stack..."
SUPABASE_WORKDIR="$workdir" node supabase/tests/archive_media_storage_api.mjs

echo "Local archive media verification finished."
