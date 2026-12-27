#!/bin/bash
set -eu
revision=${1:?Expected a release revision}
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
base=${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}
cd "$base"
for container in selanga_backend selanga_frontend; do
  actual=$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$container")
  test "$actual" = "$revision"
  printf '%s revision=%s image=%s\n' "$container" "$actual" "$(docker inspect -f '{{.Image}}' "$container")"
done
test "$(docker inspect -f '{{.HostConfig.Privileged}}' selanga_flutter_builder)" = false
test -z "$(docker port selanga_flutter_builder)"
test "$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/private-storage"}}{{.RW}}{{end}}{{end}}' selanga_flutter_builder)" = true
test "$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/private-storage"}}{{.RW}}{{end}}{{end}}' selanga_backend)" = true
builder_state=".selanga-releases/builder-current.env"
test -r "$builder_state"
. "$builder_state"
test "$(docker inspect -f '{{.Image}}' selanga_flutter_builder)" = "$FLUTTER_BUILDER_IMAGE_ID"
test "$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_flutter_builder)" = "$FLUTTER_BUILDER_REVISION"
docker exec selanga_flutter_builder pgrep -f 'node dist/mobile-build/worker' >/dev/null
test "$(docker inspect -f '{{.State.Health.Status}}' selanga_flutter_builder)" = healthy
echo 'Builder private storage mount, image identity, and worker process verified'

python3 - <<'PY'
import json, subprocess

def environment(container):
    data = json.loads(subprocess.check_output(['docker', 'inspect', container]))[0]
    return dict(item.split('=', 1) for item in data['Config']['Env'] if '=' in item)

backend = environment('selanga_backend')
builder = environment('selanga_flutter_builder')
database_url = backend.get('DATABASE_URL', '')
if not database_url:
    raise SystemExit('VERIFY_FAILED: DATABASE_URL backend aktif tidak tersedia')
if builder.get('DATABASE_URL', '') != database_url:
    raise SystemExit('VERIFY_FAILED: database worker berbeda dari backend aktif')
for key in ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT']:
    if backend.get(key) and builder.get(key) != backend.get(key):
        raise SystemExit('VERIFY_FAILED: metadata signer worker berbeda dari backend')
print('Backend and worker database/signer configuration match (values redacted)')
PY

database_name=$(docker inspect selanga_backend | python3 -c '
import json, sys, urllib.parse
data = json.load(sys.stdin)
env = dict(item.split("=", 1) for item in data[0]["Config"]["Env"] if "=" in item)
name = urllib.parse.urlsplit(env.get("DATABASE_URL", "")).path.lstrip("/")
if not name or any(not (char.isalnum() or char == "_") for char in name):
    raise SystemExit(1)
print(name)
')
echo "BACKEND_DATABASE_NAME=$database_name"

tenant=$(docker exec selanga_postgres psql -U postgres -d "$database_name" -Atc 'SELECT uuid FROM "Sekolah" ORDER BY id LIMIT 1;')
test -n "$tenant"
public_origin=${SELANGA_PUBLIC_ORIGIN:-https://selanga.com}
public_api="${public_origin}/api"
for path in "mobile/$tenant/profil" "mobile/$tenant/absensi-pegawai/hari-ini" "mobile/$tenant/absensi-siswa/kelas" "sekolah/$tenant/jenis-absensi-umum" "sekolah/$tenant/jadwal-absensi-umum"; do
  result=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time 15 \
    -H "Origin: $public_origin" "$public_api/$path")
  case "$result" in
    '401 application/json'*) ;;
    *)
      echo "VERIFY_FAILED: same-origin API GET /$path -> $result" >&2
      exit 1
      ;;
  esac
  printf 'GET /api/%s -> %s (authentication required)\n' "${path//$tenant/TENANT}" "$result"
done
result=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time 15 \
  -X PATCH -H "Origin: $public_origin" -H 'Content-Type: application/json' -d '{}' \
  "$public_api/mobile/$tenant/profil")
case "$result" in
  '401 application/json'*) ;;
  *)
    echo "VERIFY_FAILED: same-origin PATCH mobile profile -> $result" >&2
    exit 1
    ;;
esac
printf 'PATCH /api/mobile/TENANT/profil -> %s (authentication required)\n' "$result"
result=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time 15 \
  -H "Origin: $public_origin" "$public_api/public/landing/$tenant")
case "$result" in
  '200 application/json'*) ;;
  *)
    echo "VERIFY_FAILED: same-origin public tenant API -> $result" >&2
    exit 1
    ;;
esac
printf 'Public tenant API via /api -> %s\n' "$result"
result=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 \
  "https://api.selanga.com/mobile/$tenant/profil" || true)
printf 'Legacy api.selanga.com probe (informational, not a same-origin regression): %s\n' "${result:-000}"
release=".selanga-releases/backend-$revision"
frontend_port=$(docker port selanga_frontend 80/tcp | head -1 | awk -F: '{print $NF}')
case "$frontend_port" in
  ''|*[!0-9]*) echo 'VERIFY_FAILED: cannot determine frontend host port.' >&2; exit 1 ;;
esac
curl -fsS --max-time 15 "http://127.0.0.1:$frontend_port/" > "$release/frontend-container.html"
curl -fsS --max-time 15 "$public_origin/dashboard?release=$revision" > "$release/frontend-public.html"
cmp "$release/frontend-container.html" "$release/frontend-public.html"
echo 'Public frontend matches running container'
entry=$(python3 - "$release/frontend-public.html" <<'PY'
import pathlib, re, sys
html = pathlib.Path(sys.argv[1]).read_text()
match = re.search(r'<script[^>]+src="([^"]+)"', html)
if not match or not match.group(1).startswith('/assets/'):
    raise SystemExit('Missing frontend entry asset')
print(match.group(1))
PY
)
curl -fsS --max-time 15 -o /dev/null "$public_origin$entry"
echo 'Public frontend JavaScript entry returns 200'
docker exec selanga_frontend sh -ec 'test -n "$(find /usr/local/apache2/htdocs/assets -name "JadwalAbsensiUmum-*.js" -print -quit)"'
echo 'Attendance schedule frontend module present'
docker exec selanga_postgres psql -U postgres -d "$database_name" -Atc 'SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name; SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NULL AND rolled_back_at IS NULL;'
docker exec selanga_postgres psql -U postgres -d "$database_name" -Atc 'SELECT path, count(*) FROM "TabAdmin" WHERE path IN ('"'"'role_permission'"'"') GROUP BY path; SELECT count(*) FROM "SubMenuAdmin" WHERE path = '"'"'konfigurasi'"'"';'
docker inspect -f '{{.Id}}' selanga_postgres
echo 'PRODUCTION_VERIFICATION_PASSED'
