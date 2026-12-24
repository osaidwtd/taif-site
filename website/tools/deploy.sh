#!/bin/sh
# Deploys the public website, and only it: site "taif-made" in taif-app-f0cbb.
# The default site (taif-app-f0cbb.web.app) is the admin panel's old address, which the staff
# still use or are forwarded from. Never drop the :taif-made part.
set -e
cd "$(dirname "$0")/.."
stop() { echo "Refused: $1"; exit 1; }
grep -q '"site": "taif-made"' firebase.json || stop "firebase.json lost its site name"
# The panel of the staff stands under /admin of this site: a deploy without it would take it away.
grep -q '"project": "taif-app-f0cbb"' admin-panel.json 2>/dev/null || stop "the admin panel is missing here, or it is one for the test project (tools/take-admin.mjs)"
# And it shares this address with the public pages: only what was reviewed goes beside it.
git fetch -q origin live
[ -z "$(git status --porcelain)" ] && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/live)" ] || stop "only a clean copy of the branch live is deployed"
npm test
firebase deploy --only hosting:taif-made --project taif-app-f0cbb
