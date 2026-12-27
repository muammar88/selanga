import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const frontendRoot = resolve(__dirname, '../../..');
const readFrontendFile = (path: string) =>
  readFileSync(resolve(frontendRoot, path), 'utf8');

describe('frontend image API proxy configuration', () => {
  const dockerfile = readFrontendFile('Dockerfile');
  const proxyConfig = readFrontendFile('config/selanga-api.conf');
  const htaccess = readFrontendFile('config/.htaccess');
  const legacyConfig = readFrontendFile('httpd.conf');

  it('installs and loads the tracked proxy configuration in the image', () => {
    expect(dockerfile).toContain(
      'COPY ./config/selanga-api.conf /usr/local/apache2/conf/extra/selanga-api.conf',
    );
    expect(dockerfile).toContain(
      's/#LoadModule proxy_module/LoadModule proxy_module/',
    );
    expect(dockerfile).toContain(
      's/#LoadModule proxy_http_module/LoadModule proxy_http_module/',
    );
    expect(dockerfile).toContain(
      'Include conf/extra/selanga-api.conf',
    );
  });

  it('forwards only /api/ to the backend with bounded timeouts and body size', () => {
    expect(proxyConfig).toContain('ProxyRequests Off');
    expect(proxyConfig).toContain('ProxyPreserveHost On');
    expect(proxyConfig).toContain(
      'ProxyPass /api/ http://selanga_backend:3000/ connectiontimeout=5 timeout=120',
    );
    expect(proxyConfig).toContain(
      'ProxyPassReverse /api/ http://selanga_backend:3000/',
    );
    expect(proxyConfig).toContain('LimitRequestBody 104857600');
    expect(proxyConfig).not.toContain('/api/api');
  });

  it('redirects /api with a relative 308 and never exposes SPA fallback for API paths', () => {
    expect(proxyConfig).toContain('RedirectRelative On');
    expect(proxyConfig).toContain('RedirectMatch 308 "^/api$" "/api/"');

    const apiGuard = htaccess.indexOf(
      'RewriteCond %{REQUEST_URI} !^/api(?:/|$)',
    );
    const spaFallback = htaccess.indexOf('RewriteRule . /index.html [L]');
    expect(apiGuard).toBeGreaterThanOrEqual(0);
    expect(spaFallback).toBeGreaterThan(apiGuard);
  });

  it('does not keep a second active Apache configuration source', () => {
    expect(legacyConfig).not.toMatch(/VirtualHost|ProxyPass|DocumentRoot/);
    expect(legacyConfig).toContain('config/selanga-api.conf');
  });
});
