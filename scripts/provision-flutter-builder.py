"""Prepare the first builder service without starting/recreating any container.

Production: sudo python3 provision-flutter-builder.py /path/docker-compose.yml IMAGE
The template must come from the release repository, not an arbitrary remote URL.
"""
import copy
import datetime
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import yaml


SIGNING_KEYS = ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT',
                'SELANGA_ANDROID_KEYSTORE_FILE', 'SELANGA_ANDROID_KEYSTORE_PASSWORD',
                'SELANGA_ANDROID_KEY_ALIAS', 'SELANGA_ANDROID_KEY_PASSWORD']
PRIVATE_KEYS = ['SELANGA_ANDROID_KEYSTORE_PASSWORD', 'SELANGA_ANDROID_KEY_ALIAS',
                'SELANGA_ANDROID_KEY_PASSWORD']


def prepare(current, template, signing, live_env, image):
    if 'flutter_builder' in current['services']:
        raise ValueError('Builder service already exists; review rather than overwrite it')
    if any(not signing.get(key) for key in SIGNING_KEYS):
        raise ValueError('Private builder configuration is incomplete')
    candidate = copy.deepcopy(current)
    backend = candidate['services']['backEnd']
    env = backend.setdefault('environment', {})
    if not isinstance(env, dict):
        raise ValueError('Expected backend environment mapping')
    # Image-provided JWT values are still production credentials. Preserve them
    # explicitly when upgrading to an image which no longer embeds those values.
    for key, value in live_env.items():
        if key.startswith('JWT_') and key not in env:
            env[key] = value.replace('$', '$$')
    for key in ['SELANGA_SIGNING_IDENTITY', 'SELANGA_SIGNING_FINGERPRINT']:
        if env.get(key) and env[key] != signing[key]:
            raise ValueError('Existing signer metadata requires review: ' + key)
        env[key] = signing[key]
    env['PRIVATE_STORAGE_ROOT'] = '/app/private-storage'
    env['MOBILE_SOURCE_ROOT'] = '/app/Mobile'
    volumes = backend.setdefault('volumes', [])
    if any((v.split(':')[1] if isinstance(v, str) else v.get('target')) == '/app/private-storage'
           for v in volumes):
        raise ValueError('Build storage already configured; review its source before provisioning')
    volumes.append('private_build_data:/app/private-storage')
    builder = copy.deepcopy(template['services']['flutter_builder'])
    builder.pop('build', None)
    builder['image'] = image
    builder['env_file'] = ['/etc/selanga/builder.env']
    builder_env = builder['environment']
    for key in PRIVATE_KEYS:
        builder_env.pop(key, None)
    builder_env['DATABASE_URL'] = env['DATABASE_URL']
    builder_env['SELANGA_SIGNING_IDENTITY'] = signing['SELANGA_SIGNING_IDENTITY']
    builder_env['SELANGA_SIGNING_FINGERPRINT'] = signing['SELANGA_SIGNING_FINGERPRINT']
    candidate['services']['flutter_builder'] = builder
    secrets = candidate.setdefault('secrets', {})
    if 'selanga_release_keystore' in secrets:
        raise ValueError('Keystore mount already defined; review before provisioning')
    secrets['selanga_release_keystore'] = {'file': signing['SELANGA_ANDROID_KEYSTORE_FILE']}
    definitions = candidate.setdefault('volumes', {})
    for name in ['private_build_data', 'gradle_cache', 'pub_cache', 'builder_home']:
        if name in definitions:
            raise ValueError('Existing builder volume requires review: ' + name)
        definitions[name] = copy.deepcopy(template['volumes'][name])
    return candidate


def main():
    root = pathlib.Path('/home/outletpulsa/selanga')
    config_path = root / 'docker-compose.yml'
    signing_file = pathlib.Path('/etc/selanga/builder.env')
    image = sys.argv[2]
    if not image.startswith('muammar88/selanga-flutter-builder:'):
        raise SystemExit('Expected immutable Selanga builder image reference')
    live = json.loads(subprocess.check_output(['docker', 'inspect', 'selanga_backend']))[0]
    live_env = dict(item.split('=', 1) for item in live['Config']['Env'] if '=' in item)
    with tempfile.TemporaryDirectory(prefix='selanga-provision-') as tmp:
        minimal = pathlib.Path(tmp) / 'signing.json'
        minimal.write_text(json.dumps({'services': {'verify': {'image': 'unused',
            'environment': {key: '${' + key + ':?required}' for key in SIGNING_KEYS}}}}))
        rendered = subprocess.check_output(['docker', 'compose', '--env-file', str(signing_file),
            '-f', str(minimal), 'config', '--format', 'json'], stderr=subprocess.PIPE)
        signing = json.loads(rendered)['services']['verify']['environment']
    if not pathlib.Path(signing['SELANGA_ANDROID_KEYSTORE_FILE']).is_file():
        raise SystemExit('Approved keystore is missing')
    original = config_path.read_bytes()
    candidate = prepare(yaml.safe_load(original), yaml.safe_load(pathlib.Path(sys.argv[1]).read_text()),
                        signing, live_env, image)
    backup = root / '.selanga-releases' / ('builder-provision-' + datetime.datetime.now(
        datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
    backup.mkdir(parents=True, mode=0o700)
    shutil.copy2(config_path, backup / 'compose.before.yml')
    prepared = backup / 'compose.prepared.yml'
    prepared.write_text(yaml.safe_dump(candidate, sort_keys=False))
    prepared.chmod(0o600)
    rendered = json.loads(subprocess.check_output(['docker', 'compose', '-p', 'selanga',
        '--project-directory', str(root), '-f', str(prepared), 'config', '--format', 'json'],
        stderr=subprocess.PIPE))
    target_env = rendered['services']['backEnd']['environment']
    for key, value in live_env.items():
        if key.startswith('JWT_') or key in ['DATABASE_URL', 'SETTINGS_ENCRYPTION_KEY',
                'SETTINGS_ENCRYPTION_KEY_VERSION', 'PPDB_PRIVATE_UPLOAD_DIR', 'SUMBER_URL']:
            if value and str(target_env.get(key, '')) != value:
                raise SystemExit('Credential/config drift; no changes applied: ' + key)
    # Only replace the config file after validating the complete candidate.
    temporary = root / '.builder-compose.prepared.tmp'
    shutil.copyfile(prepared, temporary)
    temporary.chmod(0o600)
    os.replace(temporary, config_path)
    print('BUILDER_CONFIG_PROVISIONED backup=' + str(backup))
    print('No container was started or recreated; activation follows backed-up deployment.')


if __name__ == '__main__':
    main()
