import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..', '..');

describe('scheduled blog posts cron', () => {
  it('has the Firestore index the cron query needs', () => {
    const { indexes } = JSON.parse(readFileSync(join(root, 'firestore.indexes.json'), 'utf8')) as {
      indexes: { collectionGroup: string; fields: { fieldPath: string }[] }[];
    };
    const match = indexes.find(
      (i) => i.collectionGroup === 'blog_posts' && i.fields.map((f) => f.fieldPath).join(',') === 'status,scheduledFor',
    );
    expect(match).toBeDefined();
  });

  it('compares scheduledFor with a number, as the admin page saves it', () => {
    const route = readFileSync(join(root, 'src', 'app', 'api', 'cron', 'revalidate', 'route.ts'), 'utf8');
    expect(route).toContain("where('scheduledFor', '<=', nowMs)");
    expect(route).not.toContain('Timestamp.fromMillis');
  });
});
