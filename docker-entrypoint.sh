#!/bin/sh
set -e

mkdir -p "${ORBITCLASS_DATA_DIR:-/data}"

# Create tables (if new volume) and seed starter English demo center idempotently
node scripts/seed.mjs

exec node server.js
