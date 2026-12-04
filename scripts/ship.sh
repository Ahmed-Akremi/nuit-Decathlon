#!/usr/bin/env bash
# Deploy to Vercel (production), write the live URL into the README,
# commit it and push everything to GitHub.
# Usage, from the project folder:  bash scripts/ship.sh
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build

echo "Deploying to Vercel..."
URL=$(vercel deploy --prod --yes 2>/dev/null | grep -Eo 'https://[^ ]+\.vercel\.app' | tail -1)
if [ -z "$URL" ]; then
  echo "Could not read the deployment URL. Run 'vercel deploy --prod --yes' to see the error." >&2
  exit 1
fi
echo "Live at: $URL"

# Replace the placeholder (or a previous URL) on the "Site en ligne" line.
sed -i -E "s#^- \*\*Site en ligne :\*\* .*#- **Site en ligne :** $URL#" README.md

git add README.md
git commit -m "README: add live URL" || true
git push origin main

echo
echo "Done."
echo "  Site:   $URL"
echo "  Source: https://github.com/Ahmed-Akremi/nuit-Decathlon"
