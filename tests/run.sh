#!/bin/sh
# Corre todas las pruebas de WebCAD antes de publicar una versión.
cd "$(dirname "$0")/.." && node tests/core.test.cjs && STUB_NUM=1 node tests/smoke.test.cjs && STUB_NUM=0 node tests/smoke.test.cjs && STUB_NUM=-1 node tests/smoke.test.cjs && echo "TODO OK"
