import { describe, expect, it } from 'vitest';
import { parseBlogContent, serializeBlogContent } from '@/lib/blogContent';

describe('blog content parsing and serialization', () => {
  it('parses structured JSON blocks', () => {
    const raw = JSON.stringify([
      { id: 'a1', type: 'heading2', text: 'Intro' },
      { id: 'a2', type: 'paragraph', text: 'Paragraph text' },
      { id: 'a3', type: 'image', url: 'https://img.test/x.jpg', alt: 'Stone slab', caption: 'Project image' },
    ]);

    const blocks = parseBlogContent(raw);

    expect(blocks).toHaveLength(3);
    expect(blocks[0].type).toBe('heading2');
    expect(blocks[1].text).toBe('Paragraph text');
    expect(blocks[2].type).toBe('image');
    expect(blocks[2].alt).toBe('Stone slab');
  });

  it('falls back to legacy paragraphs for non-json body', () => {
    const legacy = 'Line one\n\nLine two\nLine three';

    const blocks = parseBlogContent(legacy);

    expect(blocks).toHaveLength(3);
    expect(blocks.every((b) => b.type === 'paragraph')).toBe(true);
    expect(blocks[0].id).toBe('legacy-1');
  });

  it('ignores invalid block types in json input', () => {
    const raw = JSON.stringify([
      { id: 'ok', type: 'quote', text: 'Keep polishing.' },
      { id: 'bad', type: 'video', text: 'unsupported' },
    ]);

    const blocks = parseBlogContent(raw);

    expect(blocks).toHaveLength(1);
    expect(blocks[0].id).toBe('ok');
  });

  it('serializes blocks with safe empty fallbacks', () => {
    const output = serializeBlogContent([
      { id: 'x1', type: 'heading3', text: 'Specs' },
      { id: 'x2', type: 'image', url: 'https://img.test/y.jpg' },
    ]);

    const parsed = JSON.parse(output) as Array<Record<string, string>>;

    expect(parsed).toHaveLength(2);
    expect(parsed[0].text).toBe('Specs');
    expect(parsed[1].alt).toBe('');
    expect(parsed[1].caption).toBe('');
  });
});
