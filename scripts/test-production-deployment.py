"""Offline regression checks; never contacts Docker, a database, or production."""
import contextlib
import io
import json
import pathlib
import subprocess
import unittest
from unittest.mock import patch


ROOT = pathlib.Path(__file__).resolve().parent
PREFLIGHT = (ROOT / 'production-preflight.sh').read_text(encoding='utf-8')
DEPLOY = (ROOT / 'deploy-backend-production.sh').read_text(encoding='utf-8')
BASH = 'C:/Program Files/Git/bin/bash.exe' if pathlib.Path('C:/Program Files/Git/bin/bash.exe').exists() else 'bash'


class DeploymentRegressionTests(unittest.TestCase):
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

    def check_target(self, services):
        code = PREFLIGHT.split("<<'CHECK_BUILDER_TARGET'\n", 1)[1].split('\nCHECK_BUILDER_TARGET', 1)[0]
        output = io.StringIO()
        with patch('subprocess.check_output', return_value=json.dumps({'services': services}).encode()) as docker:
            with contextlib.redirect_stdout(output):
                exec(compile(code, 'preflight-builder-target', 'exec'), {})
            docker.assert_called_once_with(['docker', 'compose', 'config', '--format', 'json'])
        return output.getvalue()

    def target(self):
        return {
            'backEnd': {'environment': dict.fromkeys([
                'SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT',
                'PRIVATE_STORAGE_ROOT', 'MOBILE_SOURCE_ROOT'], 'fixture')},
            'flutter_builder': {'environment': dict.fromkeys([
                'DATABASE_URL', 'PRIVATE_STORAGE_ROOT', 'SELANGA_SIGNING_IDENTITY',
                'SELANGA_SIGNING_FINGERPRINT', 'SELANGA_ANDROID_KEYSTORE_PATH',
                'SELANGA_ANDROID_KEYSTORE_PASSWORD', 'SELANGA_ANDROID_KEY_ALIAS',
                'SELANGA_ANDROID_KEY_PASSWORD'], 'private-fixture-value')},
        }

    def test_valid_target_does_not_require_metadata_in_old_container(self):
        self.assertIn('PASS', self.check_target(self.target()))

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

    def run_shell(self, snippet, setup):
        return subprocess.run([BASH, '-c', 'set -Eeuo pipefail\n' + setup + '\n' + snippet],
                              capture_output=True, text=True)

    def build_table_probe(self, table):
        snippet = DEPLOY.split('build_table_exists=', 1)[1].split('if [ "${active_builds:-0}"', 1)[0]
        setup = 'docker() { case "$*" in *to_regclass*) printf "%s\\n" "' + table + '" ;; *count*) echo 2 ;; *) return 9 ;; esac; }'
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
