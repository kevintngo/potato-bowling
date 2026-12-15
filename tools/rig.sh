#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 --python tools/rig.py -- "$PWD/art/captain.glb" "$PWD/public/captain.glb" "$PWD/src/rig.json" --height 1.72 --tris 49000
