"""Install the Selanga API location on its existing TLS vhost; preserve other apps.

Run as root on production: python3 install-selanga-api-proxy.py /path/selanga-api.conf
"""
import datetime
import pathlib
import re
import shutil
import subprocess
import sys
import time


def main():
    config = pathlib.Path('/etc/nginx/sites-enabled/outletpulsa').resolve()
    snippet = pathlib.Path('/etc/nginx/snippets/selanga-api.conf')
    replacement = pathlib.Path(sys.argv[1]).read_bytes()
    original = config.read_bytes()
    old_snippet = snippet.read_bytes() if snippet.exists() else None
    text = original.decode()
    include = '    include /etc/nginx/snippets/selanga-api.conf;'
    matches = []
    for match in re.finditer(r'(?m)^server\s*\{', text):
        end = text.find('\n}', match.end())
        if end < 0:
            raise SystemExit('Cannot determine server block boundary')
        block = text[match.start():end + 2]
        if re.search(r'server_name\s+selanga\.com\s+www\.selanga\.com\s+demo\.selanga\.com\s*;', block) and re.search(r'listen\s+443', block):
            if re.search(r'location\s+(?:\^~\s+)?/api', block):
                raise SystemExit('Existing API location requires manual review')
            matches.append((match.start(), end + 2, block))
    if len(matches) != 1:
        raise SystemExit('Expected exactly one Selanga frontend TLS block')
    start, end, block = matches[0]
    if include not in block:
        block = block.replace('server {', 'server {\n' + include, 1)
        text = text[:start] + block + text[end:]
    backup = pathlib.Path('/etc/nginx/selanga-backups') / datetime.datetime.now(
        datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    backup.mkdir(parents=True, mode=0o700)
    shutil.copy2(config, backup / 'outletpulsa.before')
    if snippet.exists():
        shutil.copy2(snippet, backup / 'selanga-api.before')
    try:
        snippet.parent.mkdir(exist_ok=True)
        snippet.write_bytes(replacement)
        snippet.chmod(0o644)
        config.write_text(text)
        subprocess.run(['nginx', '-t'], check=True)
        subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
        # Reload starts new workers asynchronously. Old workers may briefly
        # return SPA HTML; require the final API status, with a bounded wait.
        for host in ['selanga.com', 'demo.selanga.com']:
            for path, expected in [('/', '200'),
                    ('/api/mobile/550e8400-e29b-41d4-a716-446655440000/profil', '401'),
                    ('/api', '308')]:
                for attempt in range(10):
                    actual = subprocess.check_output([
                        'curl', '--resolve', host + ':443:127.0.0.1', '-sS',
                        '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '3',
                        'https://' + host + path], text=True)
                    if actual == expected:
                        break
                    time.sleep(0.5)
                if actual != expected:
                    raise RuntimeError(host + path + ' returned ' + actual)
                print(host + path + ' -> ' + actual, flush=True)
        print('NGINX_API_PROXY_VERIFIED backup=' + str(backup))
    except BaseException:
        config.write_bytes(original)
        if old_snippet is None:
            snippet.unlink(missing_ok=True)
        else:
            snippet.write_bytes(old_snippet)
        subprocess.run(['nginx', '-t'], check=True)
        subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
        print('Proxy configuration restored to previous version')
        raise


if __name__ == '__main__':
    main()
