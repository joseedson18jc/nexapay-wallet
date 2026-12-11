#!/bin/bash
set -e
cd /home/claude/nexapay
rm -rf dist bundle.html
pnpm exec parcel build index.html --dist-dir dist --no-source-maps --log-level error
pnpm exec html-inline dist/index.html > bundle.html
python3 finalize.py
