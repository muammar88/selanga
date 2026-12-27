#!/bin/bash
set -eu
base=${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}
require_builder_runtime=${SELANGA_REQUIRE_BUILDER_RUNTIME:-false}
case "$require_builder_runtime" in
  true|false) ;;
  *)
    echo "PREFLIGHT_FAILED: SELANGA_REQUIRE_BUILDER_RUNTIME harus true atau false." >&2
    exit 4
    ;;
esac
cd "$base"

# Manual preflight runs should use the same project and override order recorded
# on the active frontend container. The deployment workflow already exports
# COMPOSE_FILE/COMPOSE_PROJECT_NAME, so this only fills the manual-run gap.
compose_project=${COMPOSE_PROJECT_NAME:-selanga}
if [ -z "${COMPOSE_FILE:-}" ] && docker inspect selanga_frontend >/dev/null 2>&1; then
  active_working_dir=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project.working_dir" }}' selanga_frontend 2>/dev/null || true)
  active_project=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project" }}' selanga_frontend 2>/dev/null || true)
  active_config_files=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project.config_files" }}' selanga_frontend 2>/dev/null || true)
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
export COMPOSE_PROJECT_NAME="$compose_project"

training_overlay_active=false
IFS=':' read -r -a configured_compose_files <<< "${COMPOSE_FILE:-docker-compose.yml}"
for compose_file in "${configured_compose_files[@]}"; do
  if [ ! -f "$compose_file" ]; then
    echo "PREFLIGHT_FAILED: file Compose aktif tidak ditemukan: $compose_file" >&2
    exit 4
  fi
  if [ "$(basename "$compose_file")" = 'docker-compose.training.yml' ]; then
    training_overlay_active=true
  fi
done
unset IFS

# The training override predates one canonical production database. While it is
# still part of the active stack, use the connection already running in the
# backend instead of asking operators to duplicate a secret interpolation value.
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
    echo "PREFLIGHT_FAILED: DATABASE_URL_TRAINING tidak tersedia dan database backend aktif tidak dapat dibaca." >&2
    exit 4
  fi
  export DATABASE_URL_TRAINING
  echo 'COMPOSE_DATABASE_ENV=resolved_from_live_backend (hidden)'
fi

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

minimum_disk_gb=${SELANGA_MIN_FREE_DISK_GB:-8}
minimum_available_ram_mb=${SELANGA_MIN_AVAILABLE_RAM_MB:-2048}
available_disk_kb=$(df -Pk /var/lib/docker | awk 'NR==2 {print $4}')
available_ram_mb=$(awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo)
if [ -z "$available_disk_kb" ] || [ "$available_disk_kb" -lt $((minimum_disk_gb * 1024 * 1024)) ]; then
  echo "PREFLIGHT_FAILED: disk Docker kurang dari ${minimum_disk_gb} GiB." >&2
  exit 4
fi
if [ -z "$available_ram_mb" ] || [ "$available_ram_mb" -lt "$minimum_available_ram_mb" ]; then
  echo "PREFLIGHT_FAILED: RAM tersedia kurang dari ${minimum_available_ram_mb} MiB." >&2
  exit 4
fi
echo "Capacity PASS disk=${available_disk_kb}KiB ram_available=${available_ram_mb}MiB"
echo 'CONTAINER_MOUNTS'
docker inspect --format '{{json .Mounts}}' selanga_backend
echo 'COMPOSE_ORIGIN'
docker inspect --format '{{json .Config.Labels}}' selanga_backend
echo 'COMPOSE_SUMMARY'
docker compose config --format json | python3 -c 'import json,sys; c=json.load(sys.stdin); print(json.dumps({k:{"image":v.get("image"),"ports":v.get("ports"),"volumes":v.get("volumes")} for k,v in c["services"].items()},indent=2))'
echo 'MIGRATION_HISTORY'
docker exec selanga_postgres psql -U postgres -d "$database_name" -Atc 'SELECT migration_name, finished_at IS NOT NULL, rolled_back_at IS NOT NULL FROM "_prisma_migrations" ORDER BY started_at;'
echo 'BACKEND_FILES'
docker exec selanga_backend sh -c 'test -d prisma/migrations; printf "navigation_runtime=%s prisma_cli=%s\n" "$(test -f dist-navigation/scripts/sync-production-navigation.js && echo present || echo refresh-required)" "$(test -f node_modules/prisma/build/index.js && echo present || echo refresh-required)"; test -d Mobile && echo MOBILE_SOURCE_PRESENT; ls uploads 2>/dev/null || true'
echo 'DISK'
df -h "$PWD" /var/lib/docker
echo 'MEMORY'
free -h
echo 'PRIVATE_STORAGE'
du -sh private-uploads 2>/dev/null || true
docker exec selanga_backend sh -c 'du -sh /app/private-storage 2>/dev/null || true'
echo 'BUILDER_STATE_PRESENCE'
test -r .selanga-releases/builder-current.env && echo builder-release-recorded || echo builder-release-not-recorded
builder_build_ready=false
if docker inspect selanga_flutter_builder >/dev/null 2>&1; then
  if [ "$(docker inspect -f '{{.State.Running}}' selanga_flutter_builder)" != true ]; then
    echo "PREFLIGHT_FAILED: container builder tidak berjalan. Periksa status/log dan restart policy sebelum deployment." >&2
    exit 5
  fi
  docker inspect --format 'builder_image={{.Image}} revision={{ index .Config.Labels "org.opencontainers.image.revision"}} privileged={{.HostConfig.Privileged}} network={{.HostConfig.NetworkMode}}' selanga_flutter_builder
  docker port selanga_flutter_builder
  docker inspect selanga_flutter_builder | python3 -c 'import json,sys; e=dict(v.split("=",1) for v in json.load(sys.stdin)[0]["Config"]["Env"]); required=["DATABASE_URL","PRIVATE_STORAGE_ROOT","SELANGA_SIGNING_IDENTITY","SELANGA_SIGNING_FINGERPRINT","SELANGA_ANDROID_KEYSTORE_PATH","SELANGA_ANDROID_KEYSTORE_PASSWORD","SELANGA_ANDROID_KEY_ALIAS","SELANGA_ANDROID_KEY_PASSWORD"]; missing=[k for k in required if not e.get(k)]; print("builder_environment_presence="+json.dumps({k:bool(e.get(k)) for k in required})); raise SystemExit(1 if missing else 0)'
  if ! builder_uid=$(docker exec selanga_flutter_builder id -u); then
    echo "PREFLIGHT_FAILED: tidak dapat membaca UID runtime builder; periksa kondisi container." >&2
    exit 5
  fi
  if [ "$builder_uid" != "10001" ]; then
    echo "PREFLIGHT_FAILED: builder tidak berjalan sebagai UID 10001." >&2
    exit 5
  fi
  builder_health=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' selanga_flutter_builder 2>/dev/null || true)
  if [ "$builder_health" = healthy ]; then
    builder_build_ready=true
  fi
  echo "BUILDER_RUNTIME_STATE=running health=${builder_health:-unknown}"
else
  echo 'BUILDER_RUNTIME_STATE=absent'
  if [ "$require_builder_runtime" = true ]; then
    echo "PREFLIGHT_FAILED: container builder wajib ada dan berjalan untuk verifikasi runtime." >&2
    exit 5
  fi
  echo 'BUILDER_BOOTSTRAP_REQUIRED=true'
fi
echo "BUILD_APK_READY=$builder_build_ready"
echo 'NAVIGATION'
docker exec selanga_postgres psql -U postgres -d "$database_name" -Atc 'SELECT path, count(*) FROM "Tab" GROUP BY path HAVING count(*) > 1; SELECT name, path FROM "Submenu" ORDER BY id; SELECT path FROM "Tab" WHERE path IN ('"'"'jenis_absensi_umum'"'"', '"'"'jadwal_absensi_umum'"'"');'
echo 'ENVIRONMENT_PRESENCE_ONLY'
docker inspect selanga_backend | python3 -c 'import json,sys; e=dict(v.split("=",1) for v in json.load(sys.stdin)[0]["Config"]["Env"]); print(json.dumps({k:bool(e.get(k)) for k in ["JWT_SECRET_MOBILE","JWT_REFRESH_SECRET_MOBILE","SETTINGS_ENCRYPTION_KEY","PPDB_PRIVATE_UPLOAD_DIR"]}))'
# The running API may predate the builder feature. Validate the destination
# configuration instead; missing metadata in the old container is not a failure.
python3 - <<'CHECK_BUILDER_TARGET'
import json, subprocess

config = json.loads(subprocess.check_output(
    ['docker', 'compose', 'config', '--format', 'json']))
services = config.get('services', {})
backend = services.get('backEnd', {})
builder = services.get('flutter_builder')
if not builder:
    raise SystemExit('BUILDER_PROVISIONING_REQUIRED: Compose production belum memiliki service flutter_builder. Pasang konfigurasi builder dengan keystore produksi yang sudah disetujui sebelum deployment. Jangan membuat atau mengganti signer otomatis.')

required = {
    'backEnd': ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT',
                'PRIVATE_STORAGE_ROOT', 'MOBILE_SOURCE_ROOT'],
    'flutter_builder': ['DATABASE_URL', 'PRIVATE_STORAGE_ROOT',
                        'SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT',
                        'SELANGA_ANDROID_KEYSTORE_PATH', 'SELANGA_ANDROID_KEYSTORE_PASSWORD',
                        'SELANGA_ANDROID_KEY_ALIAS', 'SELANGA_ANDROID_KEY_PASSWORD'],
}
missing = []
for service, keys in required.items():
    env = services[service].get('environment') or {}
    missing.extend(service + '.' + key for key in keys if not env.get(key))
if missing:
    raise SystemExit('BUILDER_PROVISIONING_REQUIRED: environment target belum lengkap: ' + ', '.join(missing))

live_backend = json.loads(subprocess.check_output(
    ['docker', 'inspect', 'selanga_backend']))[0]
live_env = dict(item.split('=', 1) for item in live_backend['Config']['Env']
                if '=' in item)
live_db = live_env.get('DATABASE_URL', '')
if not live_db:
    raise SystemExit('BACKEND_DATABASE_MISSING: DATABASE_URL backend aktif tidak tersedia')
backend_env = services['backEnd'].get('environment') or {}
builder_env = builder.get('environment') or {}
if str(backend_env.get('DATABASE_URL', '')) != live_db:
    raise SystemExit('BACKEND_DATABASE_MISMATCH: target Compose tidak menunjuk database backend aktif')
if str(builder_env.get('DATABASE_URL', '')) != live_db:
    raise SystemExit('BUILDER_DATABASE_MISMATCH: database worker berbeda dari backend aktif')
for key in ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT']:
    if live_env.get(key) and str(builder_env.get(key, '')) != live_env[key]:
        raise SystemExit('BUILDER_SIGNER_MISMATCH: metadata signer worker berbeda dari backend')

def storage_mount(service):
    for volume in service.get('volumes') or []:
        if isinstance(volume, dict) and volume.get('target') == '/app/private-storage':
            return (volume.get('type'), volume.get('source'),
                    bool(volume.get('read_only', False)))
        if isinstance(volume, str):
            parts = volume.split(':')
            if len(parts) >= 2 and parts[1] == '/app/private-storage':
                return ('legacy', parts[0], ':ro' in parts[2:])
    return None

backend_storage = storage_mount(backend)
builder_storage = storage_mount(builder)
if not backend_storage or not builder_storage:
    raise SystemExit('SHARED_PRIVATE_STORAGE_MISSING: mount /app/private-storage belum lengkap')
if backend_storage[2] or builder_storage[2]:
    raise SystemExit('SHARED_PRIVATE_STORAGE_MISMATCH: private storage harus writable pada kedua service')
if backend_storage[:2] != builder_storage[:2]:
    raise SystemExit('SHARED_PRIVATE_STORAGE_MISMATCH: backend dan builder memakai source storage berbeda')
print('Builder target environment/database/signer/storage PASS (values redacted)')
CHECK_BUILDER_TARGET
echo 'UPLOAD_SIZE'
du -sh uploads
echo "PREFLIGHT_PASS build_apk_ready=$builder_build_ready"
