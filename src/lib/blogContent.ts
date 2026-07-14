export type BlogBlockType = 'paragraph' | 'heading2' | 'heading3' | 'quote' | 'image' | 'unordered-list' | 'ordered-list' | 'table' | 'sources' | 'link';

export interface BlogContentBlock {
  id: string;
  type: BlogBlockType;
  text?: string;
  url?: string;
  alt?: string;
  caption?: string;
  listItems?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
}

function normalizeBlocks(input: unknown): BlogContentBlock[] {
  if (!Array.isArray(input)) return [];

  return input
    .map((item, index) => {
      const block = item as Partial<BlogContentBlock>;
      const type = block.type;
      if (!type || !['paragraph', 'heading2', 'heading3', 'quote', 'image', 'unordered-list', 'ordered-list', 'table', 'sources', 'link'].includes(type)) return null;

      return {
        id: block.id || `block-${index + 1}`,
        type,
        text: typeof block.text === 'string' ? block.text : '',
        url: typeof block.url === 'string' ? block.url : '',
        alt: typeof block.alt === 'string' ? block.alt : '',
        caption: typeof block.caption === 'string' ? block.caption : '',
        listItems: Array.isArray(block.listItems) ? block.listItems.filter((item): item is string => typeof item === 'string') : [],
        tableHeaders: Array.isArray(block.tableHeaders) ? block.tableHeaders.filter((item): item is string => typeof item === 'string') : [],
        tableRows: Array.isArray(block.tableRows) ? block.tableRows.filter(Array.isArray).map((row) => row.filter((item): item is string => typeof item === 'string')) : [],
      } as BlogContentBlock;
    })
    .filter((block): block is BlogContentBlock => block !== null);
}

export function parseBlogContent(body: string): BlogContentBlock[] {
  const trimmed = (body || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      return normalizeBlocks(JSON.parse(trimmed));
    } catch {
      // Fall back to legacy paragraph format.
    }
  }

  return trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => ({
      id: `legacy-${index + 1}`,
      type: 'paragraph' as const,
      text: line,
    }));
}

export function serializeBlogContent(blocks: BlogContentBlock[]): string {
  return JSON.stringify(
    blocks.map((block) => ({
      id: block.id,
      type: block.type,
      text: block.text || '',
      url: block.url || '',
      alt: block.alt || '',
      caption: block.caption || '',
      listItems: block.listItems || [],
      tableHeaders: block.tableHeaders || [],
      tableRows: block.tableRows || [],
    })),
  );
}
