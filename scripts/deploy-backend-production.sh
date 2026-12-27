#!/bin/bash
# Run as root after building the immutable backend image from the release commit
# and completing frontend CI. Does not build images or reset/restore databases.
set -Eeuo pipefail
umask 077
revision=${1:?Expected a full git revision}
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
base=${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}
script_directory=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$base"
compose_project=${COMPOSE_PROJECT_NAME:-selanga}
if [ -z "${COMPOSE_FILE:-}" ] && docker inspect selanga_frontend >/dev/null 2>&1; then
  if active_working_dir=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project.working_dir" }}' selanga_frontend 2>/dev/null) &&
     active_project=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project" }}' selanga_frontend 2>/dev/null) &&
     active_config_files=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project.config_files" }}' selanga_frontend 2>/dev/null); then
    if [ -n "$active_working_dir" ] && [ "$active_working_dir" != "<no value>" ] &&
       [ -d "$active_working_dir" ] && [ -n "$active_project" ] &&
       [ "$active_project" != "<no value>" ] && [ -n "$active_config_files" ] &&
       [ "$active_config_files" != "<no value>" ]; then
      cd "$active_working_dir"
      base="$active_working_dir"
      compose_project="$active_project"
      COMPOSE_FILE=$(printf '%s' "$active_config_files" | sed 's/[[:space:]]*,[[:space:]]*/:/g')
      export COMPOSE_FILE
      export COMPOSE_PATH_SEPARATOR=':'
    fi
  fi
fi
export COMPOSE_PROJECT_NAME="$compose_project"
main_compose_file=$(realpath docker-compose.yml)
compose_args=()
compose_overlays=()
training_overlay_active=false
IFS=':' read -r -a configured_compose_files <<< "${COMPOSE_FILE:-docker-compose.yml}"
for compose_file in "${configured_compose_files[@]}"; do
  resolved_compose_file=$(realpath "$compose_file")
  compose_args+=(-f "$resolved_compose_file")
  if [ "$resolved_compose_file" != "$main_compose_file" ]; then
    compose_overlays+=("$resolved_compose_file")
  fi
  if [ "$(basename "$resolved_compose_file")" = 'docker-compose.training.yml' ]; then
    training_overlay_active=true
  fi
done
unset IFS

# Keep a temporary training override renderable from the exact connection in
# use by the live backend. The value is never printed or stored in a new file.
if [ "$training_overlay_active" = true ] && [ -z "${DATABASE_URL_TRAINING:-}" ]; then
  if ! DATABASE_URL_TRAINING=$(docker inspect selanga_backend | python3 -c '
import json, sys, urllib.parse
data = json.load(sys.stdin)
env = dict(item.split("=", 1) for item in data[0]["Config"]["Env"] if "=" in item)
raw = env.get("DATABASE_URL", "").strip()
parsed = urllib.parse.urlsplit(raw)
if not raw or not parsed.scheme or not parsed.hostname or not parsed.path.lstrip("/"):
    raise SystemExit(1)
print(raw)
'); then
    echo "DEPLOY_FAILED: DATABASE_URL_TRAINING tidak tersedia dan database backend aktif tidak dapat dibaca." >&2
    exit 4
  fi
  export DATABASE_URL_TRAINING
  echo 'COMPOSE_DATABASE_ENV=resolved_from_live_backend (hidden)'
fi

run_compose() {
  docker compose -p "$compose_project" "${compose_args[@]}" "$@"
}
exec 9>"$base/.selanga-backend-deploy.lock"
flock -n 9
bash "$script_directory/production-preflight.sh"
image="muammar88/selanga-backend:$revision"
[[ $(docker image inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$image") == "$revision" ]]
builder_required=${SELANGA_BUILDER_REQUIRED:-false}
builder_image=${SELANGA_BUILDER_IMAGE:-}
builder_state="$base/.selanga-releases/builder-current.env"
builder_override="$base/.selanga-builder-release.yml"
builder_was_running=false
builder_container_existed=false
builder_override_existed=false
builder_override_changed=false
builder_activated=false
builder_image_id=''
builder_image_ref=''
old_builder_image_id=''
old_builder_revision=''
if [ "$builder_required" = true ]; then
  [[ -n "$builder_image" ]]
  builder_image_id=$(docker image inspect -f '{{.Id}}' "$builder_image")
  builder_image_ref="$builder_image"
elif [ -r "$builder_state" ]; then
  . "$builder_state"
  builder_image_id="$FLUTTER_BUILDER_IMAGE_ID"
  builder_image_ref="$FLUTTER_BUILDER_IMAGE_REF"
  docker image inspect "$builder_image_id" >/dev/null
else
  echo "BUILDER_REQUIRED: no compatible builder image is recorded; run workflow_dispatch with force_builder=true." >&2
  exit 3
fi
if docker inspect selanga_flutter_builder >/dev/null 2>&1; then
  builder_container_existed=true
  old_builder_image_id=$(docker inspect -f '{{.Image}}' selanga_flutter_builder)
  old_builder_revision=$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_flutter_builder)
  if [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder)" = true ]; then
    builder_was_running=true
  fi
fi
if [ -f "$builder_override" ]; then
  builder_override_existed=true
fi
release="$base/.selanga-releases/backend-$revision"
if [ -f "$release/verified-revision" ] &&
   [ "$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_backend)" = "$revision" ] &&
   docker inspect selanga_flutter_builder >/dev/null 2>&1 &&
   [ "$(docker inspect -f '{{.Image}}' selanga_flutter_builder)" = "$builder_image_id" ] &&
   [ "$(docker inspect -f '{{.State.Health.Status}}' selanga_flutter_builder)" = healthy ]; then
  echo "Backend and builder release already verified: $revision"
  exit 0
fi
# Never reuse an old backup for a retry; retain every attempt for recovery.
mkdir -p "$release"
release=$(mktemp -d "$release/attempt.XXXXXX")
test ! -e "$release/database.before.dump"
mkdir -p "$release"
old_backend=$(docker inspect -f '{{.Image}}' selanga_backend)
old_backend_revision=$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_backend)
old_database=$(docker inspect -f '{{.Id}}' selanga_postgres)
backend_port=$(docker port selanga_backend 3000/tcp | head -1 | awk -F: '{print $NF}')
[[ "$backend_port" =~ ^[0-9]+$ ]]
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
cp -p docker-compose.yml "$release/compose.before.yml"
if [ -f .env ]; then cp -p .env "$release/env.before"; fi
docker image inspect "$old_backend" >/dev/null
printf '%s\n' "$old_backend" > "$release/backend.before"
docker tag "$old_backend" "muammar88/selanga-backend:rollback-${revision:0:12}"
if [ "$builder_container_existed" = true ] && [ -n "$old_builder_image_id" ]; then
  printf 'services:\n  flutter_builder:\n    image: %s\n' "$old_builder_image_id" \
    > "$release/builder.rollback.yml"
fi
if [ "$builder_override_existed" = true ]; then
  cp -p "$builder_override" "$release/builder.compose.before.yml"
fi

# Prepare a new Compose file without printing or replacing existing secrets.
python3 - "$image" "$release" <<'PY'
import base64, os, pathlib, secrets, sys, yaml
image, release = sys.argv[1:]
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
import json, subprocess
mounts = json.loads(subprocess.check_output(['docker', 'inspect', 'selanga_backend']))[0]['Mounts']
for target in ['/app/uploads', '/app/private-uploads', '/app/private-storage']:
    mounted = [m for m in mounts if m['Destination'] == target and m.get('RW')]
    if target != '/app/private-storage' and len(mounted) != 1:
        raise SystemExit('Required persistent writable mount missing: ' + target)
    if len(mounted) > 1:
        raise SystemExit('Duplicate persistent mount: ' + target)
    if not mounted:
        # Provisioning first private build storage is allowed after the stopped
        # container's internal data is copied into the release backup.
        continue
    live = mounted[0]
    matching = []
    for volume in volumes:
        if isinstance(volume, str):
            parts = volume.split(':')
            if len(parts) >= 2 and parts[1] == target:
                matching.append(volume)
        elif volume.get('target') == target:
            matching.append(volume)
    if len(matching) != 1:
        raise SystemExit('Compose mount does not preserve ' + target)
    volume = matching[0]
    source = volume.split(':')[0] if isinstance(volume, str) else volume.get('source', '')
    if live['Type'] == 'bind':
        if str((root / source).resolve()) != live['Source']:
            raise SystemExit('Compose bind source differs from live mount: ' + target)
    elif live['Type'] == 'volume':
        definition = config.get('volumes', {}).get(source) or {}
        expected = definition.get('name') or (source if definition.get('external') else 'selanga_' + source)
        if expected != live['Name']:
            raise SystemExit('Compose volume differs from live mount: ' + target)
    else:
        raise SystemExit('Unsupported persistent mount: ' + target)
backend['image'] = image
prepared = pathlib.Path(release) / 'compose.prepared.yml'
prepared.write_text(yaml.safe_dump(config, sort_keys=False))
os.chmod(prepared, 0o600)
PY

# Reject secret/connection drift rather than silently rotating production values.
python3 - "$release" "$compose_project" "${compose_overlays[@]}" <<'PY'
import json, pathlib, subprocess, sys
release = pathlib.Path(sys.argv[1])
project = sys.argv[2]
overlays = sys.argv[3:]
live = json.loads(subprocess.check_output(['docker', 'inspect', 'selanga_backend']))[0]
current = dict(item.split('=', 1) for item in live['Config']['Env'] if '=' in item)
command = [
    'docker', 'compose', '-p', project, '--project-directory', str(pathlib.Path.cwd()),
    '--env-file', str(release / 'env.prepared'),
    '-f', str(release / 'compose.prepared.yml'),
]
for overlay in overlays:
    command.extend(['-f', overlay])
command.extend(['config', '--format', 'json'])
rendered = json.loads(subprocess.check_output(command, stderr=subprocess.PIPE))
prepared = rendered['services']['backEnd'].get('environment', {})
for key in ['DATABASE_URL', 'SETTINGS_ENCRYPTION_KEY', 'SETTINGS_ENCRYPTION_KEY_VERSION',
            'SUMBER_URL', 'PPDB_PRIVATE_UPLOAD_DIR'] + [k for k in current if k.startswith('JWT_')]:
    if current.get(key) and str(prepared.get(key, '')) != current[key]:
        raise SystemExit('Production environment differs; deployment stopped before changes: ' + key)
builder_environment = rendered['services'].get('flutter_builder', {}).get('environment', {})
if str(builder_environment.get('DATABASE_URL', '')) != current.get('DATABASE_URL', ''):
    raise SystemExit('Builder database target differs from the live backend; deployment stopped before changes')
for key in ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT']:
    if current.get(key) and str(builder_environment.get(key, '')) != current[key]:
        raise SystemExit('Builder signer metadata differs from the live backend: ' + key)
PY

# A consistent final database backup is taken while the sole application writer
# is stopped. Additive migrations are retained on application rollback.
stopped=false
activated=false
backend_healthcheck() {
  expected_image=$1
  expected_revision=$2
  [ "$(docker inspect -f '{{.State.Running}}' selanga_backend 2>/dev/null)" = true ] || return 1
  [ "$(docker inspect -f '{{.Image}}' selanga_backend 2>/dev/null)" = "$expected_image" ] || return 1
  [ "$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_backend 2>/dev/null)" = "$expected_revision" ] || return 1
  health_attempt=1
  while [ "$health_attempt" -le 15 ]; do
    http_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$backend_port/mobile/550e8400-e29b-41d4-a716-446655440000/profil") || http_code=000
    if [ "$http_code" = 401 ]; then
      return 0
    fi
    health_attempt=$((health_attempt + 1))
    sleep 2
  done
  return 1
}
builder_healthcheck() {
  expected_image=$1
  [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder 2>/dev/null)" = true ] || return 1
  [ "$(docker inspect -f '{{.Image}}' selanga_flutter_builder 2>/dev/null)" = "$expected_image" ] || return 1
  health_attempt=1
  while [ "$health_attempt" -le 15 ]; do
    if [ "$(docker inspect -f '{{.State.Health.Status}}' selanga_flutter_builder 2>/dev/null)" = healthy ]; then
      return 0
    fi
    health_attempt=$((health_attempt + 1))
    sleep 2
  done
  return 1
}
rollback() {
  status=$?
  trap - EXIT INT TERM
  if [ "$status" -ne 0 ]; then
    backend_rollback_ok=false
    builder_rollback_ok=false
    if [ "$activated" = true ]; then
      if cp -p "$release/compose.before.yml" docker-compose.yml &&
         { [ ! -f "$release/env.before" ] || cp -p "$release/env.before" .env; } &&
         run_compose up -d --no-deps --pull never backEnd; then
        backend_rollback_ok=true
      fi
    elif [ "$stopped" = true ]; then
      if [ "$(docker inspect -f '{{.State.Running}}' selanga_backend 2>/dev/null)" = true ]; then
        backend_rollback_ok=true
      elif docker start selanga_backend >/dev/null; then
        backend_rollback_ok=true
      fi
    else
      backend_rollback_ok=true
    fi

    if [ "$backend_rollback_ok" = true ] &&
       ! backend_healthcheck "$old_backend" "$old_backend_revision"; then
      backend_rollback_ok=false
    fi

    builder_config_ok=true
    if [ "$builder_override_changed" = true ]; then
      if [ "$builder_override_existed" = true ]; then
        if [ -f "$release/builder.compose.before.yml" ]; then
          if ! cp -p "$release/builder.compose.before.yml" "$builder_override"; then
            builder_config_ok=false
          fi
        else
          builder_config_ok=false
        fi
      else
        if ! rm -f -- "$builder_override"; then
          builder_config_ok=false
        fi
      fi
    fi

    if [ "$builder_container_existed" = true ] && [ -n "$old_builder_image_id" ]; then
      if [ "$builder_was_running" = true ]; then
        if [ "$builder_activated" = true ]; then
          if [ -f "$release/builder.rollback.yml" ] &&
             run_compose -f "$release/builder.rollback.yml" \
               up -d --no-deps --pull never flutter_builder; then
            builder_rollback_ok=true
          fi
        elif [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder 2>/dev/null)" = true ]; then
          builder_rollback_ok=true
        elif docker start selanga_flutter_builder >/dev/null; then
          builder_rollback_ok=true
        fi
      else
        # Existing but intentionally stopped builder is restored to stopped.
        if [ "$builder_activated" = true ] &&
           [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder 2>/dev/null)" = true ]; then
          if docker stop -t 120 selanga_flutter_builder >/dev/null; then
            builder_rollback_ok=true
          fi
        elif [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder 2>/dev/null)" != true ]; then
          builder_rollback_ok=true
        fi
      fi
      if [ "$builder_rollback_ok" = true ] &&
         [ "$builder_was_running" = true ] &&
         ! builder_healthcheck "$old_builder_image_id"; then
        builder_rollback_ok=false
      fi
      if [ "$builder_rollback_ok" = true ] &&
         [ "$(docker inspect -f '{{.Image}}' selanga_flutter_builder 2>/dev/null)" != "$old_builder_image_id" ]; then
        builder_rollback_ok=false
      fi
    else
      # Bootstrap rollback must not leave a newly introduced builder alive.
      bootstrap_stop_ok=true
      if docker inspect selanga_flutter_builder >/dev/null 2>&1; then
        if [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder)" = true ]; then
          if ! docker stop -t 120 selanga_flutter_builder >/dev/null; then
            bootstrap_stop_ok=false
          fi
        fi
        if [ "$bootstrap_stop_ok" = true ] &&
           [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder)" != true ]; then
          builder_rollback_ok=true
        fi
      else
        builder_rollback_ok=true
      fi
    fi
    if [ "$builder_config_ok" != true ]; then
      builder_rollback_ok=false
    fi

    if [ "$backend_rollback_ok" = true ]; then
      echo "BACKEND_ROLLBACK_VERIFIED image=$old_backend revision=$old_backend_revision" >&2
    else
      echo "ROLLBACK_FAILED: backend sebelumnya tidak lolos image/revision/health check. Review $release." >&2
    fi
    if [ "$builder_rollback_ok" = true ]; then
      echo "BUILDER_ROLLBACK_VERIFIED bootstrap=$([ "$builder_container_existed" = true ] && echo false || echo true) image=${old_builder_image_id:-none}" >&2
    else
      echo "ROLLBACK_FAILED: builder/worker sebelumnya tidak dapat dipulihkan dan diverifikasi. Review $release." >&2
    fi
    if [ "$backend_rollback_ok" != true ] || [ "$builder_rollback_ok" != true ]; then
      exit 2
    fi
    echo "Previous backend and builder state verified. Review $release." >&2
  fi
  exit "$status"
}
trap rollback EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
private_storage_exists=$(docker exec selanga_backend sh -ec \
  'if [ -d /app/private-storage ]; then echo true; elif [ -e /app/private-storage ]; then exit 1; else echo false; fi')
case "$private_storage_exists" in
  true|false) ;;
  *) echo "Unable to determine private storage presence." >&2; exit 1 ;;
esac
private_mount_format='{{range .Mounts}}{{if eq .Destination "/app/private-storage"}}{{.Type}}:{{.Source}}:{{.RW}}{{end}}{{end}}'
previous_private_mount=$(docker inspect -f "$private_mount_format" selanga_backend)
docker stop -t 30 selanga_backend >/dev/null
stopped=true
# A first upgrade can legitimately precede the SchoolAppBuild migration.
# Only skip this query when PostgreSQL confirms the table does not exist.
build_table_exists=$(docker exec selanga_postgres psql -v ON_ERROR_STOP=1 -U postgres -d "$database_name" -Atc \
  "SELECT to_regclass('public.\"SchoolAppBuild\"') IS NOT NULL;")
active_builds=0
if [ "$build_table_exists" = t ]; then
  active_builds=$(docker exec selanga_postgres psql -v ON_ERROR_STOP=1 -U postgres -d "$database_name" -Atc \
    "SELECT count(*) FROM \"SchoolAppBuild\" WHERE status IN ('QUEUED','RUNNING');")
elif [ "$build_table_exists" != f ]; then
  echo "Unable to determine SchoolAppBuild table presence." >&2
  exit 1
fi
if [ "${active_builds:-0}" -gt 0 ]; then
  echo "BUILDER_ACTIVE_DEFERRED: ${active_builds} APK job masih QUEUED/RUNNING; deployment belum mengubah worker." >&2
  docker start selanga_backend >/dev/null
  exit 3
fi
if [ "$builder_container_existed" = true ]; then
  docker stop -t 120 selanga_flutter_builder >/dev/null
fi
docker exec selanga_postgres pg_dump -U postgres -d "$database_name" -Fc > "$release/database.before.dump"
test -s "$release/database.before.dump"
docker exec -i selanga_postgres pg_restore -l < "$release/database.before.dump" > "$release/database.backup.manifest"
test -s "$release/database.backup.manifest"
# Copy from stopped application containers so bind mounts and named volumes are
# all quiescent and represented consistently in the release backup.
mkdir "$release/uploads" "$release/private-uploads" "$release/private-storage"
docker cp selanga_backend:/app/uploads/. "$release/uploads/"
docker cp selanga_backend:/app/private-uploads/. "$release/private-uploads/"
# A legacy API can have no build storage yet. Existing storage must still copy
# successfully: never suppress permission, I/O, or backup failures.
if [ "$private_storage_exists" = true ]; then
  docker cp -a selanga_backend:/app/private-storage/. "$release/private-storage/"
fi
tar -czf "$release/storage.before.tgz" -C "$release" uploads private-uploads private-storage
tar -tzf "$release/storage.before.tgz" > "$release/storage.backup.manifest"
test -s "$release/storage.backup.manifest"
activated=true
cp "$release/env.prepared" .env
cp "$release/compose.prepared.yml" docker-compose.yml
builder_override_changed=true
printf 'services:\n  flutter_builder:\n    image: %s\n' "$builder_image_id" > "$builder_override.tmp"
mv "$builder_override.tmp" "$builder_override"
run_compose config --quiet
run_compose run --rm --no-deps backEnd npx prisma migrate deploy < /dev/null
exec 8>"$base/.selanga-navigation.lock"
flock -n 8
run_compose run --rm --no-deps \
  -e NAVIGATION_RELEASE_SHA="$revision" \
  backEnd node /app/dist-navigation/scripts/sync-production-navigation.js < /dev/null
flock -u 8
run_compose up -d --no-deps --pull never backEnd
current_private_mount=$(docker inspect -f "$private_mount_format" selanga_backend)
if [[ -z "$current_private_mount" || "$current_private_mount" != *:true ]]; then
  echo "Missing writable private storage after backend activation." >&2
  exit 1
fi
if [[ -n "$previous_private_mount" && "$previous_private_mount" != "$current_private_mount" ]]; then
  echo "Private storage mount changed during deployment." >&2
  exit 1
fi
# Only the first migration from container-local storage needs a restore.
if [[ -z "$previous_private_mount" && "$private_storage_exists" = true ]]; then
  docker cp -a "$release/private-storage/." selanga_backend:/app/private-storage/
  backup_private_count=$(find "$release/private-storage" -type f | wc -l | tr -d ' ')
  live_private_count=$(docker exec selanga_backend sh -c 'find /app/private-storage -type f | wc -l' | tr -d ' ')
  if [ "$live_private_count" -lt "$backup_private_count" ]; then
    echo "Private storage restore/count mismatch after mount preparation." >&2
    exit 1
  fi
fi
healthy=false
for attempt in $(seq 1 15); do
  http_code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$backend_port/mobile/550e8400-e29b-41d4-a716-446655440000/profil") || http_code=000
  if [ "$http_code" = 401 ]; then
    healthy=true
    break
  fi
  sleep 2
done
[[ "$healthy" = true ]]
[[ $(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_backend) == "$revision" ]]
[[ $(docker inspect -f '{{.Id}}' selanga_postgres) == "$old_database" ]]
builder_activated=true
run_compose -f "$builder_override" \
  up -d --no-deps --pull never flutter_builder
builder_healthy=false
for attempt in $(seq 1 15); do
  if [ "$(docker inspect -f '{{.State.Health.Status}}' selanga_flutter_builder)" = healthy ]; then
    builder_healthy=true
    break
  fi
  sleep 2
done
[[ "$builder_healthy" = true ]]
docker exec selanga_flutter_builder sh -ec '
  cd /app/private-storage
  for dir in school-app-build-logs app-build-workspaces school-app-build-artifacts; do
    mkdir -p "$dir"
    probe=$(mktemp "$dir/.deploy-write.XXXXXX")
    rm -- "$probe"
  done'
[[ $(docker inspect -f '{{.Image}}' selanga_flutter_builder) == "$builder_image_id" ]]
builder_revision=$(docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' selanga_flutter_builder)
builder_digest=$(docker image inspect -f '{{join .RepoDigests ","}}' "$builder_image_id")
cat > "$builder_state.tmp" <<EOF
FLUTTER_BUILDER_IMAGE_ID="$builder_image_id"
FLUTTER_BUILDER_IMAGE_REF="$builder_image_ref"
FLUTTER_BUILDER_REVISION="$builder_revision"
FLUTTER_BUILDER_DIGEST="$builder_digest"
DEPLOYED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
EOF
mv "$builder_state.tmp" "$builder_state"
docker exec selanga_backend npx prisma migrate status
printf 'BACKEND_DEPLOY_VERIFIED revision=%s backup=%s\n' "$revision" "$release"
printf '%s\n' "$revision" > "$release/verified-revision"
printf '%s\n' "$revision" > "$base/.selanga-releases/backend-$revision/verified-revision"
printf 'BUILDER_DEPLOY_VERIFIED image=%s revision=%s\n' "$builder_image_id" "$builder_revision"
