/**
 * Download header for a file named after a customer. Headers only allow plain
 * characters, and phones type D’Abreau with a curly apostrophe, which made the
 * whole PDF fail. The real name goes in filename*, with a plain fallback beside it.
 */
export function attachmentHeader(fileName: string): string {
  const plain = fileName
    .normalize('NFKD')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\x20-\x7e]|["\\]/g, '');
  const encoded = encodeURIComponent(fileName.replace(/[\r\n]/g, '')).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
}
