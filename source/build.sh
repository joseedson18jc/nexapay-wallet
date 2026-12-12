#!/bin/bash
set -e
cd "$(dirname "$0")"
# NEXAPAY_AI_ENDPOINT=/api/claude ./build.sh   → copy for Vercel (the page talks to api/claude.js)
# ./build.sh                                   → static copy (GitHub Pages): visitors add their own key
rm -rf dist bundle.html out
pnpm exec parcel build index.html --dist-dir dist --no-source-maps --public-url ./ --log-level error
pnpm exec html-inline dist/index.html > bundle.html
python3 finalize.py
