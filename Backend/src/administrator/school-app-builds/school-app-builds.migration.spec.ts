import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('administrator platform 073 migration CHECK ownership', () => {
  it('only checks columns belonging to the table being altered', () => {
    const sql = readFileSync(
      resolve(
        __dirname,
        '../../../prisma/migrations/20261127160000_administrator_platform_073/migration.sql',
      ),
      'utf8',
    );
    const columnsByTable = new Map<string, Set<string>>();
    for (const table of sql.matchAll(/CREATE TABLE "([^"]+)"\s*\(([\s\S]*?)\n\);/g)) {
      columnsByTable.set(
        table[1],
        new Set(
          Array.from(table[2].matchAll(/^\s*"([^"]+)"\s+/gm), (column) => column[1]),
        ),
      );
    }

    let checkedConstraints = 0;
    for (const alter of sql.matchAll(/ALTER TABLE "([^"]+)"\s+([\s\S]*?);/g)) {
      for (const check of alter[2].matchAll(/ADD CONSTRAINT "([^"]+)" CHECK\s*\(([^;]*?)\)(?=\s*(?:,|$))/g)) {
        const columns = columnsByTable.get(alter[1]);
        expect(columns).toBeDefined();
        for (const reference of check[2].matchAll(/"([^"]+)"/g)) {
          if (!columns?.has(reference[1])) {
            throw new Error(
              `${check[1]} references missing column ${alter[1]}.${reference[1]}`,
            );
          }
        }
        checkedConstraints += 1;
      }
    }
    expect(checkedConstraints).toBeGreaterThan(0);
  });
});
