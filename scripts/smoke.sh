#!/usr/bin/env bash
# Walks every endpoint and spec rule against a FRESH stack.
# Counts assume a clean database:
#   docker-compose down && docker-compose up -d db && npm run dev
# then: ./scripts/smoke.sh
set -euo pipefail

B=http://localhost:3000
say() { printf '\n=== %s ===\n' "$1"; }
token() { python3 -c 'import json,sys;print(json.load(sys.stdin)["token"])'; }
field() { python3 -c "import json,sys;print(json.load(sys.stdin)$1)"; }

say "1. health (readiness: app up AND db reachable)"
curl -s $B/health

say "2. logins (auth stub: account id + role -> token)"
ADMIN=$(curl -s -X POST $B/auth/login -H 'content-type: application/json' -d '{"accountId":0,"role":"admin"}' | token)
M1=$(curl -s -X POST $B/auth/login -H 'content-type: application/json' -d '{"accountId":1,"role":"member"}' | token)
M2=$(curl -s -X POST $B/auth/login -H 'content-type: application/json' -d '{"accountId":2,"role":"member"}' | token)
echo "tokens acquired"

say "3. member hitting an admin endpoint -> 403"
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/admin/notifications -H "authorization: Bearer $M2" -H 'content-type: application/json' -d '{}'

say "4. create FILTER notification (US + min 1 credit -> accounts 2 and 4)"
FILTER=$(curl -s -X POST $B/admin/notifications -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' \
  -d '{"type":"filter","headline":"New books for you","filter":{"countries":["US"],"creditsMin":1}}' | field '["id"]')
echo "created definition $FILTER (inactive by default)"

say "5. eval while still a draft -> 0 evaluated, 0 created"
curl -s -X POST $B/admin/jobs/run-filter-eval -H "authorization: Bearer $ADMIN"; echo

say "6. arm it, eval again -> 2 instances"
curl -s -X PATCH $B/admin/notifications/$FILTER -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' -d '{"active":true}'; echo
curl -s -X POST $B/admin/jobs/run-filter-eval -H "authorization: Bearer $ADMIN"; echo

say "7. re-run in the same month -> 0 (once per calendar month)"
curl -s -X POST $B/admin/jobs/run-filter-eval -H "authorization: Bearer $ADMIN"; echo

say "8. account 2 sees it; account 1 (0 credits) does not"
curl -s $B/notifications -H "authorization: Bearer $M2" | field '["notifications"][0]["headline"]'
curl -s $B/notifications -H "authorization: Bearer $M1" | field '["notifications"].__len__()'

say "9. click -> 204; clicking again is still 204; feed shows clicked: true"
IID=$(curl -s $B/notifications -H "authorization: Bearer $M2" | field '["notifications"][0]["instanceId"]')
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/notifications/$IID/click -H "authorization: Bearer $M2"
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/notifications/$IID/click -H "authorization: Bearer $M2"
curl -s $B/notifications -H "authorization: Bearer $M2" | field '["notifications"][0]["clicked"]'

say "10. another member clicking that instance -> 404"
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/notifications/$IID/click -H "authorization: Bearer $M1"

say "11. EVENT notification: create, arm, ingest -> appears immediately (no delay)"
EVENT=$(curl -s -X POST $B/admin/notifications -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' \
  -d '{"type":"event","headline":"Welcome aboard","eventType":"enrolled"}' | field '["id"]')
curl -s -X PATCH $B/admin/notifications/$EVENT -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' -d '{"active":true}'; echo
curl -s -X POST $B/events -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' -d '{"eventType":"enrolled","accountId":1}'; echo
curl -s $B/notifications -H "authorization: Bearer $M1" | field '["notifications"][0]["headline"]'

say "12. events fire EVERY time (second ingest -> feed size 2)"
curl -s -X POST $B/events -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' -d '{"eventType":"enrolled","accountId":1}'; echo
curl -s $B/notifications -H "authorization: Bearer $M1" | field '["notifications"].__len__()'

say "13. audiobook pre-enroll without a publication date -> 400"
curl -s -o /dev/null -w '%{http_code}\n' -X POST $B/events -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' \
  -d '{"eventType":"preenroll_audiobook","accountId":1}'

say "14. CSV upload (ids 1,2,2 -> recipients 2; future send date -> not visible yet)"
printf 'accountId\n1\n2\n2\n' > /tmp/smoke-ids.csv
CSVRESP=$(curl -s -X POST $B/admin/notifications/csv -H "authorization: Bearer $ADMIN" \
  -F file=@/tmp/smoke-ids.csv -F headline="A gift is coming" -F sendDate="2099-01-01T12:00:00Z")
echo "$CSVRESP"
CSVID=$(echo "$CSVRESP" | field '["id"]')
curl -s $B/notifications -H "authorization: Bearer $M2" | field '["notifications"].__len__()'

say "15. toggling active on the csv -> 422 (one-time send, not editable)"
curl -s -o /dev/null -w '%{http_code}\n' -X PATCH $B/admin/notifications/$CSVID -H "authorization: Bearer $ADMIN" -H 'content-type: application/json' -d '{"active":false}'

say "16. remove the filter notification -> gone from the feed even though seen"
curl -s -X POST $B/admin/notifications/$FILTER/remove -H "authorization: Bearer $ADMIN"; echo
curl -s $B/notifications -H "authorization: Bearer $M2" | field '["notifications"].__len__()'

say "17. cleanup job (nothing past the window yet -> 0)"
curl -s -X POST $B/admin/jobs/run-cleanup -H "authorization: Bearer $ADMIN"; echo

say "DONE — every expectation annotated inline"
