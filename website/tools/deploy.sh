#!/bin/sh
# Deploys the public website, and only it: site "taif-made" in taif-app-f0cbb.
# The admin panel lives on the default site (taif-app-f0cbb.web.app). Never drop the :taif-made part.
set -e
cd "$(dirname "$0")/.."
grep -q '"site": "taif-made"' firebase.json || { echo "firebase.json lost its site name: refusing to deploy"; exit 1; }
npm test
firebase deploy --only hosting:taif-made --project taif-app-f0cbb
