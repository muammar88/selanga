"""Test first provisioning without Docker, production access, or PyYAML."""
import importlib.util
import pathlib
import sys
import types
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('provision', pathlib.Path(__file__).with_name('provision-flutter-builder.py'))
provision = importlib.util.module_from_spec(spec)
with patch.dict(sys.modules, {'yaml': types.ModuleType('yaml')}):
    spec.loader.exec_module(provision)


class ProvisionTests(unittest.TestCase):
    def setUp(self):
        self.current = {'services': {
            'backEnd': {'image': 'old-api', 'environment': {'DATABASE_URL': '${DATABASE_URL}', 'JWT_SECRET': '${JWT_SECRET}'},
                        'volumes': ['./uploads:/app/uploads', './private:/app/private-uploads']},
            'frontEnd': {'image': 'old-web', 'ports': ['8089:80']},
            'postgres': {'image': 'postgres:15', 'volumes': ['postgres_data:/var/lib/postgresql/data']}},
            'volumes': {'postgres_data': None}}
        self.template = {'services': {'flutter_builder': {'build': {'context': '.'},
            'environment': {key: '${' + key + '}' for key in provision.PRIVATE_KEYS},
            'cap_drop': ['ALL'], 'volumes': ['private_build_data:/app/private-storage']}},
            'volumes': dict.fromkeys(['private_build_data', 'gradle_cache', 'pub_cache', 'builder_home'])}
        self.signing = dict.fromkeys(provision.SIGNING_KEYS, 'private-fixture')
        self.image = 'muammar88/selanga-flutter-builder:' + 'a' * 40

    def prepare(self, live=None):
        return provision.prepare(self.current, self.template, self.signing, live or {}, self.image)

    def test_preserves_existing_apps_database_and_mounts(self):
        result = self.prepare()
        for service in ['frontEnd', 'postgres']:
            self.assertEqual(result['services'][service], self.current['services'][service])
        self.assertEqual(result['services']['backEnd']['image'], 'old-api')
        self.assertEqual(result['services']['backEnd']['volumes'][:2], self.current['services']['backEnd']['volumes'])
        self.assertNotIn('flutter_builder', self.current['services'])

    def test_preserves_image_provided_mobile_secrets_and_literal_dollars(self):
        result = self.prepare({'JWT_SECRET_MOBILE': 'fixture$value'})
        env = result['services']['backEnd']['environment']
        self.assertEqual(env['JWT_SECRET'], '${JWT_SECRET}')
        self.assertEqual(env['JWT_SECRET_MOBILE'], 'fixture$$value')

    def test_private_signing_only_in_worker_env_file(self):
        result = self.prepare()
        for key in provision.PRIVATE_KEYS:
            self.assertNotIn(key, result['services']['backEnd']['environment'])
            self.assertNotIn(key, result['services']['flutter_builder']['environment'])
        self.assertEqual(result['services']['flutter_builder']['env_file'], ['/etc/selanga/builder.env'])
        self.assertNotIn('build', result['services']['flutter_builder'])

    def test_worker_uses_same_database_and_shared_storage(self):
        result = self.prepare()
        self.assertEqual(result['services']['flutter_builder']['environment']['DATABASE_URL'], '${DATABASE_URL}')
        self.assertIn('private_build_data:/app/private-storage', result['services']['backEnd']['volumes'])
        self.assertEqual(result['services']['flutter_builder']['image'], self.image)

    def test_missing_signing_fails(self):
        self.signing['SELANGA_ANDROID_KEY_PASSWORD'] = ''
        with self.assertRaises(ValueError): self.prepare()

    def test_existing_service_not_overwritten(self):
        self.current['services']['flutter_builder'] = {'image': 'operator-owned'}
        with self.assertRaises(ValueError): self.prepare()

    def test_existing_storage_not_replaced(self):
        self.current['services']['backEnd']['volumes'].append('./custom:/app/private-storage')
        with self.assertRaises(ValueError): self.prepare()

    def test_existing_signer_not_rotated(self):
        self.current['services']['backEnd']['environment']['SELANGA_SIGNING_IDENTITY'] = 'original'
        with self.assertRaises(ValueError): self.prepare()


if __name__ == '__main__': unittest.main()
