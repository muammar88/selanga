import { INestApplication } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { AbstractLoader } from '@nestjs/serve-static/dist/loaders/abstract.loader';
import { ExpressLoader } from '@nestjs/serve-static/dist/loaders/express.loader';
import { Test } from '@nestjs/testing';
import * as fs from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { PpdbPublicFilesSecurityModule } from './ppdb-public-files.module';

describe('PPDB public static file protection', () => {
  let app: INestApplication;
  let staticDirectory: string;

  beforeAll(async () => {
    staticDirectory = await fs.mkdtemp(join(tmpdir(), 'selanga-static-'));
    await fs.mkdir(join(staticDirectory, 'ppdb'), { recursive: true });
    await fs.mkdir(join(staticDirectory, 'ppdb-other'), {
      recursive: true,
    });
    await fs.writeFile(
      join(staticDirectory, 'ppdb', 'legacy.html'),
      '<script>alert(1)</script>',
    );
    await fs.writeFile(
      join(staticDirectory, 'ppdb', 'legacy.pdf'),
      '%PDF-1.4\n%%EOF\n',
    );
    await fs.writeFile(
      join(staticDirectory, 'ppdb-other', 'allowed.txt'),
      'public logo fixture',
    );

    const testingModule = Test.createTestingModule({
      imports: [
        PpdbPublicFilesSecurityModule,
        ServeStaticModule.forRoot({
          rootPath: staticDirectory,
          serveRoot: '/public',
        }),
      ],
    });
    testingModule
      .overrideProvider(AbstractLoader)
      .useValue(new ExpressLoader());
    const moduleRef = await testingModule.compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (
      staticDirectory.startsWith(tmpdir()) &&
      staticDirectory.includes('selanga-static-')
    ) {
      await fs.rm(staticDirectory, { recursive: true, force: true });
    }
  });

  it.each([
    '/public/ppdb/legacy.html',
    '/public/ppdb/legacy.pdf',
    '/public/PPDB/legacy.pdf',
    '/public/%70pdb/legacy.pdf',
    '/public/ppdb%2Flegacy.pdf',
    '/public/ppdb%252Flegacy.pdf',
    '/public/ppdb//legacy.pdf',
    '/public/ppdb/./legacy.pdf',
    '/public/ppdb/../ppdb/legacy.pdf',
  ])('blocks GET %s', async (url) => {
    const response = await request(app.getHttpServer()).get(url);

    expect(response.status).toBe(404);
    expect(response.text || '').not.toContain('<script>');
    expect(response.text || '').not.toContain('%PDF-');
  });

  it.each([
    '/public/ppdb/legacy.html',
    '/public/%70pdb/legacy.pdf',
    '/public/ppdb%2Flegacy.pdf',
  ])('blocks HEAD %s', async (url) => {
    const response = await request(app.getHttpServer()).head(url);

    expect(response.status).toBe(404);
  });

  it('keeps other public static files available', async () => {
    const response = await request(app.getHttpServer()).get(
      '/public/ppdb-other/allowed.txt',
    );

    expect(response.status).toBe(200);
    expect(response.text).toBe('public logo fixture');
  });
});
