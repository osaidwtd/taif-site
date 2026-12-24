#!/bin/sh
# Deploys the public website, and only it: site "taif-made" in taif-app-f0cbb.
# The default site (taif-app-f0cbb.web.app) is the admin panel's old address, which the staff
# still use or are forwarded from. Never drop the :taif-made part.
set -e
cd "$(dirname "$0")/.."
stop() { echo "Refused: $1"; exit 1; }
grep -q '"site": "taif-made"' firebase.json || stop "firebase.json lost its site name"
# The branch live is what stands on the domain. Whoever has something new brings it in there first
# (git push origin HEAD:live). Git takes that only from a branch that contains what is live already,
# so two branches that wait for their moment cannot undo each other. And as the panel of the staff
# shares this address with the public pages, only what was reviewed goes there.
git fetch -q origin live
[ -z "$(git status --porcelain)" ] && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/live)" ] || stop "only a clean copy of the branch live is deployed"
# That panel stands under /admin of this site: a deploy without it would take it away.
if [ -f admin-panel.json ]; then
  grep -q '"project": "taif-app-f0cbb"' admin-panel.json || stop "the admin panel here is one for the test project (tools/take-admin.mjs)"
elif [ "$(curl -s -m 60 -o /dev/null -w '%{http_code}' https://madebytaif.com/admin/)" != 302 ]; then
  stop "the domain has the admin panel, or does not answer, and there is none here (tools/take-admin.mjs)"
fi
npm test
firebase deploy --only hosting:taif-made --project taif-app-f0cbb
