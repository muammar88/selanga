#!/bin/bash
set -eu
revision=${1:?Expected a release revision}
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
cd /home/outletpulsa/selanga
for container in selanga_backend selanga_frontend selanga_flutter_builder; do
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
docker exec selanga_flutter_builder pgrep -f 'node dist/mobile-build/worker' >/dev/null
test "$(docker inspect -f '{{.State.Health.Status}}' selanga_flutter_builder)" = healthy
echo 'Builder private storage mount, image identity, and worker process verified'
tenant=$(docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT uuid FROM "Sekolah" ORDER BY id LIMIT 1;')
test -n "$tenant"
for path in "mobile/$tenant/profil" "mobile/$tenant/absensi-pegawai/hari-ini" "mobile/$tenant/absensi-siswa/kelas" "sekolah/$tenant/jenis-absensi-umum" "sekolah/$tenant/jadwal-absensi-umum"; do
  status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://api.selanga.com/$path")
  test "$status" = 401
  printf 'GET /%s -> %s (authentication required)\n' "${path//$tenant/TENANT}" "$status"
done
status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 -X PATCH -H 'Content-Type: application/json' -d '{}' "https://api.selanga.com/mobile/$tenant/profil")
test "$status" = 401
printf 'PATCH mobile profile -> %s (authentication required)\n' "$status"
status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://api.selanga.com/public/landing/$tenant")
test "$status" = 200
printf 'Public tenant API -> %s\n' "$status"
release=".selanga-releases/backend-$revision"
curl -fsS --max-time 15 http://127.0.0.1:8089/ > "$release/frontend-container.html"
curl -fsS --max-time 15 "https://selanga.com/dashboard?release=$revision" > "$release/frontend-public.html"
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
curl -fsS --max-time 15 -o /dev/null "https://selanga.com$entry"
echo 'Public frontend JavaScript entry returns 200'
docker exec selanga_frontend sh -ec 'test -n "$(find /usr/local/apache2/htdocs/assets -name "JadwalAbsensiUmum-*.js" -print -quit)"'
echo 'Attendance schedule frontend module present'
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name; SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NULL AND rolled_back_at IS NULL;'
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT path, count(*) FROM "TabAdmin" WHERE path IN ('"'"'role_permission'"'"') GROUP BY path; SELECT count(*) FROM "SubMenuAdmin" WHERE path = '"'"'konfigurasi'"'"';'
docker inspect -f '{{.Id}}' selanga_postgres
echo 'PRODUCTION_VERIFICATION_PASSED'
