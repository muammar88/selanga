#!/bin/bash
# Run as root after building the immutable backend image from the release commit
# and completing frontend CI. Does not build images or reset/restore databases.
set -Eeuo pipefail
umask 077
revision=${1:?Expected a full git revision}
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
base=/home/outletpulsa/selanga
cd "$base"
exec 9>"$base/.selanga-backend-deploy.lock"
flock -n 9
image="muammar88/selanga-backend:$revision"
frontend="muammar88/selanga-frontend:$revision"
[[ $(docker image inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$image") == "$revision" ]]
[[ $(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_frontend) == "$revision" ]]
release="$base/.selanga-releases/backend-$revision"
resume=${2:-}
if [ "$resume" = --resume ]; then
  test -s "$release/database.before.dump"
  test -s "$release/database.backup.manifest"
  test -s "$release/compose.prepared.yml"
  test -s "$release/env.prepared"
  old_backend=$(cat "$release/backend.before")
  old_database=$(docker inspect -f '{{.Id}}' selanga_postgres)
  test "$(docker inspect -f '{{.Image}}' selanga_backend)" = "$old_backend"
else
test ! -e "$release/database.before.dump"
mkdir -p "$release"
old_backend=$(docker inspect -f '{{.Image}}' selanga_backend)
old_database=$(docker inspect -f '{{.Id}}' selanga_postgres)
cp -p docker-compose.yml "$release/compose.before.yml"
if [ -f .env ]; then cp -p .env "$release/env.before"; fi
docker image inspect "$old_backend" >/dev/null
printf '%s\n' "$old_backend" > "$release/backend.before"
docker tag "$old_backend" "muammar88/selanga-backend:rollback-${revision:0:12}"

# Preserve private files from the old container as well as the public bind mount.
mkdir -p private-uploads/ppdb
if docker exec selanga_backend test -d /app/private-uploads; then
  docker cp selanga_backend:/app/private-uploads/. private-uploads/
fi
tar -czf "$release/uploads.before.tgz" uploads private-uploads

# Prepare a new Compose file without printing or replacing existing secrets.
python3 - "$image" "$frontend" "$release" <<'PY'
import base64, os, pathlib, secrets, sys, yaml
image, frontend, release = sys.argv[1:]
root = pathlib.Path.cwd()
config = yaml.safe_load((root / 'docker-compose.yml').read_text())
backend = config['services']['backEnd']
environment = backend.setdefault('environment', {})
if not isinstance(environment, dict):
    raise SystemExit('Expected environment mapping')
env_path = root / '.env'
lines = env_path.read_text().splitlines() if env_path.exists() else []
values = dict(line.split('=', 1) for line in lines if '=' in line and not line.lstrip().startswith('#'))
key = values.get('SETTINGS_ENCRYPTION_KEY', '').strip().strip('"').strip("'")
if not key:
    key = base64.b64encode(secrets.token_bytes(32)).decode()
    lines.append('SETTINGS_ENCRYPTION_KEY=' + key)
if len(base64.b64decode(key, validate=True)) != 32:
    raise SystemExit('Invalid settings encryption key')
env_tmp = pathlib.Path(release) / 'env.prepared'
env_tmp.write_text('\n'.join(lines) + '\n')
os.chmod(env_tmp, 0o600)
environment['SETTINGS_ENCRYPTION_KEY'] = '${SETTINGS_ENCRYPTION_KEY}'
environment['SETTINGS_ENCRYPTION_KEY_VERSION'] = '${SETTINGS_ENCRYPTION_KEY_VERSION:-1}'
environment['PPDB_PRIVATE_UPLOAD_DIR'] = '/app/private-uploads/ppdb'
volumes = backend.setdefault('volumes', [])
if any((isinstance(v, str) and v.split(':')[1] == '/app/private-uploads') or
       (isinstance(v, dict) and v.get('target') == '/app/private-uploads') for v in volumes):
    raise SystemExit('Private uploads already mounted; review preservation before deploying')
volumes.append(str(root / 'private-uploads') + ':/app/private-uploads')
backend['image'] = image
config['services']['frontEnd']['image'] = frontend
prepared = pathlib.Path(release) / 'compose.prepared.yml'
prepared.write_text(yaml.safe_dump(config, sort_keys=False))
os.chmod(prepared, 0o600)
PY
fi

# A consistent final database backup is taken while the sole application writer
# is stopped. Additive migrations are retained on application rollback.
stopped=false
activated=false
rollback() {
  status=$?
  trap - ERR
  if [ "$status" -ne 0 ]; then
    if [ "$activated" = true ]; then
      cp -p "$release/compose.before.yml" docker-compose.yml
      if [ -f "$release/env.before" ]; then cp -p "$release/env.before" .env; fi
      docker compose -p selanga -f docker-compose.yml up -d --no-deps --pull never backEnd
    elif [ "$stopped" = true ]; then
      docker start selanga_backend >/dev/null
    fi
    echo "Backend release failed; previous application restored. Review $release." >&2
  fi
  exit "$status"
}
trap rollback ERR
docker stop -t 30 selanga_backend >/dev/null
stopped=true
if [ "$resume" != --resume ]; then
  docker exec selanga_postgres pg_dump -U postgres -d selanga_db -Fc > "$release/database.before.dump"
  test -s "$release/database.before.dump"
  docker exec -i selanga_postgres pg_restore -l < "$release/database.before.dump" > "$release/database.backup.manifest"
fi
cp "$release/env.prepared" .env
cp "$release/compose.prepared.yml" docker-compose.yml
activated=true
docker compose -p selanga -f docker-compose.yml config --quiet
docker compose -p selanga -f docker-compose.yml run --rm --no-deps backEnd npx prisma migrate deploy < /dev/null
exec 8>"$base/.selanga-navigation.lock"
flock -n 8
docker compose -p selanga -f docker-compose.yml run --rm --no-deps \
  -e NAVIGATION_RELEASE_SHA="$revision" \
  backEnd /app/node_modules/.bin/ts-node --transpile-only \
  scripts/sync-production-navigation.ts < /dev/null
flock -u 8
docker compose -p selanga -f docker-compose.yml run --rm --no-deps backEnd npx ts-node --transpile-only scripts/migrate-settings-secrets.ts --dry-run < /dev/null
docker compose -p selanga -f docker-compose.yml run --rm --no-deps backEnd npx ts-node --transpile-only scripts/migrate-ppdb-files.ts < /dev/null > "$release/ppdb-dry-run.json"
# This copy is non-destructive and only runs after the dry-run returned zero.
docker compose -p selanga -f docker-compose.yml run --rm --no-deps backEnd npx ts-node --transpile-only scripts/migrate-ppdb-files.ts --apply --confirm < /dev/null > "$release/ppdb-copy.json"
docker compose -p selanga -f docker-compose.yml up -d --no-deps --pull never backEnd
healthy=false
for attempt in $(seq 1 15); do
  if [ "$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://127.0.0.1:3000/mobile/550e8400-e29b-41d4-a716-446655440000/profil || true)" = 401 ]; then
    healthy=true
    break
  fi
  sleep 2
done
[[ "$healthy" = true ]]
[[ $(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_backend) == "$revision" ]]
[[ $(docker inspect -f '{{.Id}}' selanga_postgres) == "$old_database" ]]
docker exec selanga_backend npx prisma migrate status
printf 'BACKEND_DEPLOY_VERIFIED revision=%s backup=%s\n' "$revision" "$release"
printf '%s\n' "$revision" > "$release/verified-revision"
