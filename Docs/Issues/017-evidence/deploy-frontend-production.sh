#!/bin/bash
# Issue 017: reuse the verified existing image; never build or touch the database.
set -eu
umask 077
cd /home/outletpulsa/selanga
old_image=$(docker inspect -f '{{.Image}}' selanga_frontend)
backend_before=$(docker inspect -f '{{.Id}}' selanga_backend)
db_before=$(docker inspect -f '{{.Id}}' selanga_postgres)
new_image=sha256:4d3772e9435a44012443ce14e28ea1d6415d4d6e9ac83b585c1d5f9f3cbf1223
[ "$old_image" = sha256:ecffc0060584309ab32acdfeff5b517ab6dbe01b8af21d7a6c728742606fffed ]
docker image inspect "$new_image" >/dev/null
release_dir="$PWD/.selanga-releases/017-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$release_dir"
cp -p docker-compose.yml "$release_dir/docker-compose.before.yml"
printf '%s\n' "$old_image" > "$release_dir/previous-image-id"
printf '%s\n' "$new_image" > "$release_dir/release-image-id"
docker tag "$old_image" muammar88/selanga-frontend:rollback-017-ecffc0060584
cat > "$release_dir/rollback.sh" <<'ROLLBACK'
#!/bin/sh
set -eu
cd /home/outletpulsa/selanga
saved=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
old_image=$(cat "$saved/previous-image-id")
docker image inspect "$old_image" >/dev/null
cp -p "$saved/docker-compose.before.yml" docker-compose.yml
docker compose -p selanga -f docker-compose.yml up -d --no-deps --force-recreate --pull never frontEnd
actual=$(docker inspect -f '{{.Image}}' selanga_frontend)
[ "$actual" = "$old_image" ]
curl --retry 5 --retry-delay 2 --retry-connrefused -fsS --max-time 10 http://127.0.0.1:8089/ >/dev/null
printf 'Rollback verified: %s\n' "$actual"
ROLLBACK
chmod 700 "$release_dir/rollback.sh"
changed=false
on_exit() {
  result=$?
  trap - EXIT
  if [ "$result" -ne 0 ] && [ "$changed" = true ]; then
    echo 'Release failed; restoring frontend.' >&2
    if ! "$release_dir/rollback.sh"; then
      echo "ROLLBACK_FAILED: $release_dir/rollback.sh" >&2
      exit 2
    fi
  fi
  exit "$result"
}
trap on_exit EXIT
python3 - "$new_image" <<'PY'
import pathlib, re, sys
p = pathlib.Path('docker-compose.yml')
s = p.read_text()
s, count = re.subn(
    r'(^  frontEnd:\n(?:    [^\n]*\n)*?    image:) [^\n]*',
    lambda m: m[1] + ' ' + sys.argv[1], s, count=1, flags=re.M)
if count != 1:
    raise SystemExit('Expected exactly one frontend image field')
p.with_suffix('.yml.017-tmp').write_text(s)
PY
docker compose -p selanga -f docker-compose.yml.017-tmp config --quiet
changed=true
mv docker-compose.yml.017-tmp docker-compose.yml
docker compose -p selanga -f docker-compose.yml up -d --no-deps --force-recreate --pull never frontEnd
[ "$(docker inspect -f '{{.Image}}' selanga_frontend)" = "$new_image" ]
curl --retry 5 --retry-delay 2 --retry-connrefused -fsS --max-time 10 http://127.0.0.1:8089/ > "$release_dir/index.served.html"
grep -Fq '/assets/index-4Efum6w5.js' "$release_dir/index.served.html"
curl --retry 3 --retry-delay 2 -fsS --max-time 15 https://selanga.com/dashboard > "$release_dir/index.public.html"
cmp "$release_dir/index.served.html" "$release_dir/index.public.html"
[ "$(docker inspect -f '{{.Id}}' selanga_backend)" = "$backend_before" ]
[ "$(docker inspect -f '{{.Id}}' selanga_postgres)" = "$db_before" ]
printf 'DEPLOY_VERIFIED image=%s\n' "$new_image"
printf 'ROLLBACK_COMMAND=sudo %s/rollback.sh\n' "$release_dir"
printf 'BACKEND_AND_DATABASE_UNCHANGED\n'
docker ps --filter name=selanga_frontend
# end
