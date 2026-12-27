"""Offline regression checks; never contacts Docker, a database, or production."""
import contextlib
import io
import json
import pathlib
import subprocess
import tempfile
import unittest
from unittest.mock import patch


ROOT = pathlib.Path(__file__).resolve().parent
PREFLIGHT = (ROOT / 'production-preflight.sh').read_text(encoding='utf-8')
DEPLOY = (ROOT / 'deploy-backend-production.sh').read_text(encoding='utf-8')
VERIFY = (ROOT / 'verify-production.sh').read_text(encoding='utf-8')
BASH = 'C:/Program Files/Git/bin/bash.exe' if pathlib.Path('C:/Program Files/Git/bin/bash.exe').exists() else 'bash'


class DeploymentRegressionTests(unittest.TestCase):
    def test_preflight_uses_configured_base_for_capacity_output(self):
        self.assertIn('base=${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}', PREFLIGHT)
        self.assertIn('df -h "$PWD" /var/lib/docker', PREFLIGHT)
        self.assertNotIn('df -h /home/outletpulsa/selanga /var/lib/docker', PREFLIGHT)

    def test_verification_uses_configured_base(self):
        self.assertIn('base=${SELANGA_DEPLOY_BASE:-/home/outletpulsa/selanga}', VERIFY)
        self.assertIn('cd "$base"', VERIFY)
        self.assertNotIn('\ncd /home/outletpulsa/selanga\n', VERIFY)

    def test_database_queries_follow_the_live_backend_database(self):
        for script in [PREFLIGHT, DEPLOY, VERIFY]:
            self.assertNotIn('-d selanga_db', script)
            self.assertIn('-d "$database_name"', script)
            self.assertIn('BACKEND_DATABASE_NAME=$database_name', script)

    def test_deploy_preserves_all_active_compose_files(self):
        self.assertIn('read -r -a configured_compose_files <<< "${COMPOSE_FILE:-docker-compose.yml}"', DEPLOY)
        self.assertIn('compose_overlays+=("$resolved_compose_file")', DEPLOY)
        self.assertIn('docker compose -p "$compose_project" "${compose_args[@]}" "$@"', DEPLOY)
        self.assertNotIn('docker compose -p selanga -f docker-compose.yml', DEPLOY)

    def test_verification_uses_recorded_builder_revision(self):
        self.assertNotIn(
            'for container in selanga_backend selanga_frontend selanga_flutter_builder;',
            VERIFY,
        )
        self.assertIn(
            '= "$FLUTTER_BUILDER_REVISION"',
            VERIFY,
        )

    def test_verification_checks_same_origin_api(self):
        self.assertIn('public_api="${public_origin}/api"', VERIFY)
        self.assertIn('"$public_api/$path"', VERIFY)
        self.assertIn('Legacy api.selanga.com probe (informational', VERIFY)

    def test_deploy_uses_the_running_backend_host_port(self):
        self.assertIn("backend_port=$(docker port selanga_backend 3000/tcp", DEPLOY)
        self.assertIn('http://127.0.0.1:$backend_port/', DEPLOY)
        self.assertNotIn('http://127.0.0.1:3000/', DEPLOY)

    def test_stopped_worker_reports_state_instead_of_wrong_uid(self):
        section = PREFLIGHT.split('if docker inspect selanga_flutter_builder', 1)[1].split("\necho 'NAVIGATION'", 1)[0]
        setup = '''docker() {
          case "$*" in
            'inspect selanga_flutter_builder') return 0 ;;
            *State.Running*) echo false ;;
            *) echo unexpected-docker-call >&2; return 9 ;;
          esac
        }'''
        result = self.run_shell('if docker inspect selanga_flutter_builder' + section, setup)
        self.assertEqual(result.returncode, 5)
        self.assertIn('container builder tidak berjalan', result.stderr)
        self.assertNotIn('UID 10001', result.stderr)
        self.assertNotIn('unexpected-docker-call', result.stderr)

    def builder_section(self):
        return PREFLIGHT.split("echo 'BUILDER_STATE_PRESENCE'\n", 1)[1].split(
            "\necho 'NAVIGATION'", 1
        )[0]

    def test_absent_builder_is_reported_without_claiming_build_ready(self):
        result = self.run_shell(
            self.builder_section(),
            '''require_builder_runtime=false
docker() {
  case "$*" in
    'inspect selanga_flutter_builder') return 1 ;;
    *) echo unexpected-docker-call >&2; return 9 ;;
  esac
}''',
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('BUILDER_RUNTIME_STATE=absent', result.stdout)
        self.assertIn('BUILDER_BOOTSTRAP_REQUIRED=true', result.stdout)
        self.assertIn('BUILD_APK_READY=false', result.stdout)

    def test_runtime_preflight_requires_builder_container(self):
        result = self.run_shell(
            self.builder_section(),
            '''require_builder_runtime=true
docker() {
  case "$*" in
    'inspect selanga_flutter_builder') return 1 ;;
    *) echo unexpected-docker-call >&2; return 9 ;;
  esac
}''',
        )
        self.assertEqual(result.returncode, 5)
        self.assertIn('wajib ada dan berjalan', result.stderr)

    def test_training_override_uses_live_backend_database_without_printing_it(self):
        section = PREFLIGHT.split('training_overlay_active=false\n', 1)[1].split(
            '\nminimum_disk_gb=', 1
        )[0]
        with tempfile.TemporaryDirectory() as tmp:
            training = pathlib.Path(tmp) / 'docker-compose.training.yml'
            training.write_text('services: {}\n', encoding='utf-8')
            fixture = 'postgresql://builder:private-fixture@postgres:5432/selanga_fixture'
            backend = json.dumps([{'Config': {'Env': ['DATABASE_URL=' + fixture]}}])
            setup = (
                'training_overlay_active=false\n'
                'COMPOSE_FILE=docker-compose.training.yml\n'
                'python3() { python "$@"; }\n'
            )
            result = subprocess.run(
                [BASH, '-c',
                 'set -Eeuo pipefail\n' + setup
                 + "docker() { if [ \"$1\" = inspect ]; then printf '%s' '"
                 + backend + "' ; else return 9; fi; }\n"
                 + section
                 + '\n[ "$DATABASE_URL_TRAINING" = "' + fixture + '" ]'
                 + '\nprintf "resolved=true database=%s" "$database_name"\n'],
                capture_output=True, text=True, cwd=tmp,
            )
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('resolved=true database=selanga_fixture', result.stdout)
        self.assertNotIn('private-fixture', result.stdout)
        self.assertNotIn('private-fixture', result.stderr)

    def check_target(self, services, live_database='postgresql://user:private-fixture@postgres:5432/selanga_actual'):
        code = PREFLIGHT.split("<<'CHECK_BUILDER_TARGET'\n", 1)[1].split('\nCHECK_BUILDER_TARGET', 1)[0]
        live = [{'Config': {'Env': [
            'DATABASE_URL=' + live_database,
            'SELANGA_SIGNING_IDENTITY=selanga-test',
            'SELANGA_SIGNING_FINGERPRINT=' + 'A' * 64,
        ]}}]
        output = io.StringIO()
        with patch(
            'subprocess.check_output',
            side_effect=[
                json.dumps({'services': services}).encode(),
                json.dumps(live).encode(),
            ],
        ) as docker:
            with contextlib.redirect_stdout(output):
                exec(compile(code, 'preflight-builder-target', 'exec'), {})
            docker.assert_any_call(['docker', 'compose', 'config', '--format', 'json'])
            docker.assert_any_call(['docker', 'inspect', 'selanga_backend'])
        return output.getvalue()

    def target(self):
        database = 'postgresql://user:private-fixture@postgres:5432/selanga_actual'
        storage = [{
            'type': 'bind',
            'source': '/srv/selanga/private-storage',
            'target': '/app/private-storage',
            'read_only': False,
        }]
        return {
            'backEnd': {'environment': dict.fromkeys([
                'SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT',
                'PRIVATE_STORAGE_ROOT', 'MOBILE_SOURCE_ROOT'], 'fixture'),
                'volumes': [dict(item) for item in storage]},
            'flutter_builder': {
                'environment': dict.fromkeys([
                    'DATABASE_URL', 'PRIVATE_STORAGE_ROOT', 'SELANGA_SIGNING_IDENTITY',
                    'SELANGA_SIGNING_FINGERPRINT', 'SELANGA_ANDROID_KEYSTORE_PATH',
                    'SELANGA_ANDROID_KEYSTORE_PASSWORD', 'SELANGA_ANDROID_KEY_ALIAS',
                    'SELANGA_ANDROID_KEY_PASSWORD'], 'private-fixture-value'),
                'volumes': [dict(item) for item in storage],
            },
        }

    def sign_target(self, target):
        environment = {
            'SELANGA_SIGNING_IDENTITY': 'selanga-test',
            'SELANGA_SIGNING_FINGERPRINT': 'A' * 64,
            'DATABASE_URL': 'postgresql://user:private-fixture@postgres:5432/selanga_actual',
        }
        target['backEnd']['environment'].update(environment)
        target['flutter_builder']['environment'].update(environment)
        return target

    def test_valid_target_does_not_require_metadata_in_old_container(self):
        target = self.sign_target(self.target())
        self.assertIn('PASS', self.check_target(target))

    def test_legacy_compose_requires_explicit_provisioning(self):
        with self.assertRaisesRegex(SystemExit, 'BUILDER_PROVISIONING_REQUIRED.*flutter_builder'):
            self.check_target({'backEnd': {'environment': {}}})

    def test_missing_target_keys_identified_without_secret_values(self):
        target = self.target()
        target['flutter_builder']['environment']['SELANGA_ANDROID_KEY_PASSWORD'] = ''
        with self.assertRaises(SystemExit) as error:
            self.check_target(target)
        self.assertIn('flutter_builder.SELANGA_ANDROID_KEY_PASSWORD', str(error.exception))
        self.assertNotIn('private-fixture-value', str(error.exception))

    def test_worker_database_mismatch_is_rejected_without_printing_credentials(self):
        target = self.sign_target(self.target())
        target['flutter_builder']['environment']['DATABASE_URL'] = (
            'postgresql://user:private-fixture@postgres:5432/wrong_database'
        )
        with self.assertRaises(SystemExit) as error:
            self.check_target(target)
        self.assertIn('BUILDER_DATABASE_MISMATCH', str(error.exception))
        self.assertNotIn('private-fixture', str(error.exception))

    def test_backend_and_builder_must_share_physical_private_storage(self):
        target = self.sign_target(self.target())
        target['flutter_builder']['volumes'][0]['source'] = '/srv/other/private-storage'
        with self.assertRaises(SystemExit) as error:
            self.check_target(target)
        self.assertIn('SHARED_PRIVATE_STORAGE_MISMATCH', str(error.exception))

    def run_shell(self, snippet, setup):
        return subprocess.run([BASH, '-c', 'set -Eeuo pipefail\n' + setup + '\n' + snippet],
                              capture_output=True, text=True)

    def build_table_probe(self, table):
        snippet = DEPLOY.split('build_table_exists=', 1)[1].split('if [ "${active_builds:-0}"', 1)[0]
        setup = (
            'database_name=selanga_fixture\n'
            'docker() { case "$*" in *to_regclass*) printf "%s\\n" "' + table
            + '" ;; *count*) echo 2 ;; *) return 9 ;; esac; }'
        )
        return self.run_shell('build_table_exists=' + snippet + '\nprintf "active=%s" "$active_builds"', setup)

    def test_first_upgrade_without_table(self):
        result = self.build_table_probe('f')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, 'active=0')

    def test_existing_queue_is_counted(self):
        result = self.build_table_probe('t')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, 'active=2')

    def test_unexpected_table_probe_fails(self):
        self.assertNotEqual(self.build_table_probe('').returncode, 0)

    def test_legacy_storage_absence_skips_copy(self):
        snippet = DEPLOY.split('if [ "$private_storage_exists" = true ]; then', 1)[1].split('\nfi', 1)[0]
        result = self.run_shell('if [ "$private_storage_exists" = true ]; then' + snippet + '\nfi',
                                'private_storage_exists=false\ndocker() { echo unexpected; return 9; }')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout, '')

    def test_existing_storage_backup_failure_is_fatal(self):
        snippet = DEPLOY.split('if [ "$private_storage_exists" = true ]; then', 1)[1].split('\nfi', 1)[0]
        result = self.run_shell('if [ "$private_storage_exists" = true ]; then' + snippet + '\nfi',
                                'private_storage_exists=true\nrelease=/unused\ndocker() { return 9; }')
        self.assertEqual(result.returncode, 9)


if __name__ == '__main__':
    unittest.main()
