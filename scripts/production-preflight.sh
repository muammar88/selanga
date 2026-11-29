#!/bin/bash
set -eu
cd "${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}"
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
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT migration_name, finished_at IS NOT NULL, rolled_back_at IS NOT NULL FROM "_prisma_migrations" ORDER BY started_at;'
echo 'BACKEND_FILES'
docker exec selanga_backend sh -c 'test -d prisma/migrations; printf "navigation_runtime=%s prisma_cli=%s\n" "$(test -f dist-navigation/scripts/sync-production-navigation.js && echo present || echo refresh-required)" "$(test -f node_modules/prisma/build/index.js && echo present || echo refresh-required)"; test -d Mobile && echo MOBILE_SOURCE_PRESENT; ls uploads 2>/dev/null || true'
echo 'DISK'
df -h /home/outletpulsa/selanga /var/lib/docker
echo 'MEMORY'
free -h
echo 'PRIVATE_STORAGE'
du -sh private-uploads 2>/dev/null || true
docker exec selanga_backend sh -c 'du -sh /app/private-storage 2>/dev/null || true'
echo 'BUILDER_STATE_PRESENCE'
test -r .selanga-releases/builder-current.env && echo builder-release-recorded || echo builder-release-not-recorded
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
fi
echo 'NAVIGATION'
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT path, count(*) FROM "Tab" GROUP BY path HAVING count(*) > 1; SELECT name, path FROM "Submenu" ORDER BY id; SELECT path FROM "Tab" WHERE path IN ('"'"'jenis_absensi_umum'"'"', '"'"'jadwal_absensi_umum'"'"');'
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
print('Builder target environment PASS (values redacted)')
CHECK_BUILDER_TARGET
echo 'UPLOAD_SIZE'
du -sh uploads
