#!/bin/sh
# Corre todas las pruebas de WebCAD sobre dist/index.html (generalo antes con: npm run build).
cd "$(dirname "$0")/.." && node tests/core.test.cjs && STUB_NUM=1 node tests/smoke.test.cjs && STUB_NUM=0 node tests/smoke.test.cjs && STUB_NUM=-1 node tests/smoke.test.cjs && node tests/menu-layout.test.cjs && node tests/performance-frasco.test.cjs && echo "TODO OK"
