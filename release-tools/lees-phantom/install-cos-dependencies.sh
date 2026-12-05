#!/usr/bin/env bash
set -euo pipefail

tools_dir="$(cd "$(dirname "$0")" && pwd)"
environment="$1"

python3 -m venv "$environment"
"$environment/bin/python" -m pip install --only-binary=:all: --require-hashes \
  -r "$tools_dir/cos-build-requirements.txt"
"$environment/bin/python" -m pip install --no-build-isolation --require-hashes \
  -r "$tools_dir/cos-requirements.txt"
"$environment/bin/python" -m pip check
