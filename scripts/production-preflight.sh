#!/bin/bash
set -eu
cd /home/outletpulsa/selanga
echo 'CONTAINER_MOUNTS'
docker inspect --format '{{json .Mounts}}' selanga_backend
echo 'COMPOSE_ORIGIN'
docker inspect --format '{{json .Config.Labels}}' selanga_backend
echo 'COMPOSE_SUMMARY'
docker compose config --format json | python3 -c 'import json,sys; c=json.load(sys.stdin); print(json.dumps({k:{"image":v.get("image"),"ports":v.get("ports"),"volumes":v.get("volumes")} for k,v in c["services"].items()},indent=2))'
echo 'MIGRATION_HISTORY'
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT migration_name, finished_at IS NOT NULL, rolled_back_at IS NOT NULL FROM "_prisma_migrations" ORDER BY started_at;'
echo 'BACKEND_FILES'
docker exec selanga_backend sh -c 'ls prisma/migrations; ls scripts; test ! -d src/mobile || echo MOBILE_SOURCE_PRESENT; ls uploads 2>/dev/null || true'
echo 'DISK'
df -h /home/outletpulsa/selanga
echo 'NAVIGATION'
docker exec selanga_postgres psql -U postgres -d selanga_db -Atc 'SELECT path, count(*) FROM "Tab" GROUP BY path HAVING count(*) > 1; SELECT name, path FROM "Submenu" ORDER BY id; SELECT path FROM "Tab" WHERE path IN ('"'"'jenis_absensi_umum'"'"', '"'"'jadwal_absensi_umum'"'"');'
echo 'ENVIRONMENT_PRESENCE_ONLY'
docker inspect selanga_backend | python3 -c 'import json,sys; e=dict(v.split("=",1) for v in json.load(sys.stdin)[0]["Config"]["Env"]); print(json.dumps({k:bool(e.get(k)) for k in ["JWT_SECRET_MOBILE","JWT_REFRESH_SECRET_MOBILE","SETTINGS_ENCRYPTION_KEY","PPDB_PRIVATE_UPLOAD_DIR"]}))'
echo 'UPLOAD_SIZE'
du -sh uploads
