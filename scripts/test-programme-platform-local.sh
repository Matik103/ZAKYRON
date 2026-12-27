#!/usr/bin/env bash
# Disposable local verification for every repository SQL security/contract test.
# Never links to or mutates the production project.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI is required. Start a disposable local Supabase instance first." >&2
  exit 1
fi

status="$(supabase status -o json 2>/dev/null)" || {
  echo "Local Supabase is not running. Start it with 'supabase start'." >&2
  exit 1
}
project_ref="$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("PROJECT_ID", ""))' <<< "$status")"
if [[ "$project_ref" == "knkxdzaglerpytxafmjv" ]]; then
  echo "Refusing to run database tests against the production project." >&2
  exit 1
fi

db_url="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["DB_URL"])' <<< "$status")"
if [[ -z "$db_url" ]]; then
  echo "Could not resolve the local database URL." >&2
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required to execute repository SQL tests." >&2
  exit 1
fi

shopt -s nullglob
test_files=(supabase/tests/*.sql)
if (( ${#test_files[@]} == 0 )); then
  echo "No SQL tests found under supabase/tests/." >&2
  exit 1
fi

echo "Running ${#test_files[@]} SQL test files against the local Supabase database (project: ${project_ref:-unknown})..."
for file in "${test_files[@]}"; do
  echo
  echo "==> $file"
  psql "$db_url" -v ON_ERROR_STOP=1 -f "$file"
done

echo
echo "All ${#test_files[@]} repository SQL test files passed."
