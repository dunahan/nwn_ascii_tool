#!/bin/sh
set -eu
cd "$(dirname "$0")"
command -v go >/dev/null 2>&1 || { echo 'Go 1.26.2 or newer is required.' >&2; exit 1; }
(cd source && GOOS=js GOARCH=wasm go build -trimpath -o ../converter.wasm ./cmd/wasm)
GOROOT=$(go env GOROOT)
cp "$GOROOT/lib/wasm/wasm_exec.js" ./wasm_exec.js
cp "$GOROOT/LICENSE" ./LICENSE.Go.txt
echo 'Updated converter.wasm and its matching Go runtime.'
