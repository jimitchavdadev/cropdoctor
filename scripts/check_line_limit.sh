#!/usr/bin/env bash
set -euo pipefail
MAX_LINES=200
violations=0
while IFS= read -r -d '' file; do
  lines=$(wc -l < "$file")
  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo "VIOLATION: $file has $lines lines (limit: $MAX_LINES)"
    violations=$((violations + 1))
  fi
done < <(find . -path './.git' -prune -o -path './.venv' -prune -o -path '*/node_modules' -prune -o -path '*/dist' -prune -o -path './mlruns' -prune -o -path './minio_data' -prune -o -type f \( -name '*.py' -o -name '*.ts' -o -name '*.tsx' -o -name '*.css' -o -name '*.html' -o -name '*.sh' -o -name '*.yml' \) -print0)
[ "$violations" -eq 0 ] && echo "Line-limit check passed." || exit 1
