#!/usr/bin/env bash
set -euo pipefail

# AI Companion launcher for macOS and Linux (Pop!_OS)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d "venv" ]; then
  echo "Creating virtual environment..."
  python3 -m venv venv
fi

source venv/bin/activate

python -m pip install -q -r requirements.txt

export PYTHONUNBUFFERED=1
python app.py "$@"
