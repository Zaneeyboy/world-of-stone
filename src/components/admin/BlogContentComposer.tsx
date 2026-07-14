'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { HiDotsVertical, HiPhotograph, HiTrash } from 'react-icons/hi';
import { getFirebaseAuthHeaders } from '@/lib/clientAuthHeaders';
import type { BlogBlockType, BlogContentBlock } from '@/lib/blogContent';
import { parseBlogContent, serializeBlogContent } from '@/lib/blogContent';

const ACCOUNT_HASH = process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH ?? '';

type Props = {
  value: string;
  onChange: (next: string) => void;
};

function makeBlock(type: BlogBlockType): BlogContentBlock {
  const id = `block-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (type === 'image') {
    return { id, type, url: '', alt: '', caption: '' };
  }

  if (type === 'unordered-list' || type === 'ordered-list' || type === 'sources') {
    return { id, type, listItems: [''] };
  }

  if (type === 'link') {
    return { id, type, text: '', url: '', caption: '' };
  }

  if (type === 'table') {
    return {
      id,
      type,
      tableHeaders: ['Feature', 'Option A', 'Option B'],
      tableRows: [
        ['', '', ''],
        ['', '', ''],
      ],
    };
  }

  return { id, type, text: '' };
}

async function uploadImageFile(file: File): Promise<string> {
  const headers = await getFirebaseAuthHeaders();
  const res = await fetch('/api/upload', { method: 'POST', headers });
  if (!res.ok) throw new Error('Failed to get upload URL');

  const { uploadURL, id } = (await res.json()) as { uploadURL: string; id: string };
  const body = new FormData();
  body.append('file', file);

  const up = await fetch(uploadURL, { method: 'POST', body });
  if (!up.ok) throw new Error('Cloudflare upload failed');

  return `https://imagedelivery.net/${ACCOUNT_HASH}/${id}/public`;
}

export default function BlogContentComposer({ value, onChange }: Props) {
  const [blocks, setBlocks] = useState<BlogContentBlock[]>(() => parseBlogContent(value));
  const [uploading, setUploading] = useState(false);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingImageBlockRef = useRef<string | null>(null);
  const draggingIdRef = useRef<string | null>(null);

  useEffect(() => {
    setBlocks(parseBlogContent(value));
  }, [value]);

  const updateBlocks = (next: BlogContentBlock[]) => {
    setBlocks(next);
    onChange(serializeBlogContent(next));
  };

  const isEmpty = useMemo(() => blocks.length === 0, [blocks.length]);

  const addBlock = (type: BlogBlockType) => {
    updateBlocks([...blocks, makeBlock(type)]);
  };

  const removeBlock = (index: number) => {
    updateBlocks(blocks.filter((_, i) => i !== index));
  };

  const updateBlock = (index: number, patch: Partial<BlogContentBlock>) => {
    const next = [...blocks];
    next[index] = { ...next[index], ...patch };
    updateBlocks(next);
  };

  const startUploadForBlock = (blockId: string) => {
    pendingImageBlockRef.current = blockId;
    fileInputRef.current?.click();
  };

  const applyUploadedImage = async (file: File, blockId: string) => {
    try {
      setUploading(true);
      const imageUrl = await uploadImageFile(file);
      const idx = blocks.findIndex((b) => b.id === blockId);
      if (idx === -1) return;
      updateBlock(idx, { url: imageUrl });
      toast.success('Image uploaded');
    } catch (error) {
      console.error(error);
      toast.error('Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInput = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const blockId = pendingImageBlockRef.current;
    event.target.value = '';
    pendingImageBlockRef.current = null;
    if (!file || !blockId) return;
    await applyUploadedImage(file, blockId);
  };

  const onDragStart = (blockId: string) => {
    draggingIdRef.current = blockId;
    setDraggingId(blockId);
  };

  const onDrop = (targetId: string) => {
    const sourceId = draggingIdRef.current;
    draggingIdRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;

    const sourceIndex = blocks.findIndex((b) => b.id === sourceId);
    const targetIndex = blocks.findIndex((b) => b.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const next = [...blocks];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    updateBlocks(next);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    updateBlocks(next);
  };

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap gap-2'>
        <button
          type='button'
          onClick={() => addBlock('heading2')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Heading 2
        </button>
        <button
          type='button'
          onClick={() => addBlock('heading3')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Heading 3
        </button>
        <button
          type='button'
          onClick={() => addBlock('paragraph')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Paragraph
        </button>
        <button
          type='button'
          onClick={() => addBlock('quote')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Quote
        </button>
        <button
          type='button'
          onClick={() => addBlock('unordered-list')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Bulleted List
        </button>
        <button
          type='button'
          onClick={() => addBlock('ordered-list')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Numbered List
        </button>
        <button
          type='button'
          onClick={() => addBlock('table')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Comparison Table
        </button>
        <button
          type='button'
          onClick={() => addBlock('sources')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Sources List
        </button>
        <button
          type='button'
          onClick={() => addBlock('link')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Resource Link
        </button>
        <button
          type='button'
          onClick={() => addBlock('image')}
          className='admin-modal-control px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary hover:text-admin-text-primary'
        >
          + Image
        </button>
      </div>

      {isEmpty ? (
        <div className='rounded-lg border border-dashed border-admin-border p-6 text-sm text-admin-text-secondary'>
          Start by adding blocks. Drag and drop blocks to reorder and build a compelling story flow.
        </div>
      ) : (
        <div className='space-y-3 animate-stagger'>
          {blocks.map((block, index) => (
            <div
              key={block.id}
              draggable
              onDragStart={() => onDragStart(block.id)}
              onDragEnd={() => {
                setDraggingId(null);
                setDragOverId(null);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDragEnter={() => setDragOverId(block.id)}
              onDrop={() => onDrop(block.id)}
              className={`rounded-lg border bg-admin-bg p-4 space-y-3 transition-all duration-200 ${dragOverId === block.id ? 'border-admin-accent-primary ring-2 ring-admin-accent-primary/25 bg-admin-accent-primary-light/20' : 'border-admin-border'} ${draggingId === block.id ? 'opacity-60 scale-[0.99]' : ''}`}
              style={{ cursor: draggingId === block.id ? 'grabbing' : 'grab' }}
            >
              <div className='flex items-center justify-between'>
                <div className='inline-flex items-center gap-2'>
                  <HiDotsVertical size={14} className='text-admin-text-secondary' />
                  <p className='text-[11px] uppercase tracking-[0.16em] text-admin-text-secondary'>{block.type}</p>
                </div>

                <div className='flex items-center gap-1'>
                  <button
                    type='button'
                    onClick={() => moveBlock(index, -1)}
                    disabled={index === 0}
                    className='px-2 py-1 rounded border border-admin-border text-admin-text-secondary text-[11px] disabled:opacity-40'
                    title='Move up'
                  >
                    Up
                  </button>
                  <button
                    type='button'
                    onClick={() => moveBlock(index, 1)}
                    disabled={index === blocks.length - 1}
                    className='px-2 py-1 rounded border border-admin-border text-admin-text-secondary text-[11px] disabled:opacity-40'
                    title='Move down'
                  >
                    Down
                  </button>
                  <button type='button' onClick={() => removeBlock(index)} className='p-1.5 rounded border border-red-300 text-red-600'>
                    <HiTrash size={12} />
                  </button>
                </div>
              </div>

              {(block.type === 'paragraph' || block.type === 'heading2' || block.type === 'heading3' || block.type === 'quote') && (
                <textarea
                  value={block.text || ''}
                  onChange={(e) => updateBlock(index, { text: e.target.value })}
                  rows={block.type === 'paragraph' ? 4 : 2}
                  className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  placeholder={block.type === 'quote' ? 'Quote text...' : 'Write content...'}
                />
              )}

              {(block.type === 'unordered-list' || block.type === 'ordered-list' || block.type === 'sources') && (
                <div className='space-y-2'>
                  {(block.listItems ?? []).map((item, listIdx) => (
                    <div key={`${block.id}-item-${listIdx}`} className='flex items-center gap-2'>
                      <span className='w-6 text-xs text-admin-text-secondary'>{block.type === 'ordered-list' ? `${listIdx + 1}.` : '•'}</span>
                      <input
                        value={item}
                        onChange={(e) => {
                          const next = [...(block.listItems ?? [])];
                          next[listIdx] = e.target.value;
                          updateBlock(index, { listItems: next });
                        }}
                        placeholder={block.type === 'sources' ? 'Source URL or citation text' : 'List item'}
                        className='flex-1 border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                      />
                      <button
                        type='button'
                        onClick={() => {
                          const next = (block.listItems ?? []).filter((_, i) => i !== listIdx);
                          updateBlock(index, { listItems: next.length ? next : [''] });
                        }}
                        className='px-2 py-1 rounded border border-red-300 text-red-600 text-xs'
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type='button'
                    onClick={() => updateBlock(index, { listItems: [...(block.listItems ?? []), ''] })}
                    className='px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary'
                  >
                    + Add Item
                  </button>
                </div>
              )}

              {block.type === 'table' && (
                <div className='space-y-3 overflow-x-auto'>
                  <table className='w-full min-w-140 text-xs border border-admin-border rounded-lg overflow-hidden'>
                    <thead>
                      <tr className='bg-admin-surface'>
                        {(block.tableHeaders ?? []).map((header, headerIdx) => (
                          <th key={`${block.id}-h-${headerIdx}`} className='p-2 border-b border-admin-border'>
                            <input
                              value={header}
                              onChange={(e) => {
                                const next = [...(block.tableHeaders ?? [])];
                                next[headerIdx] = e.target.value;
                                updateBlock(index, { tableHeaders: next });
                              }}
                              placeholder='Header'
                              className='w-full border border-admin-border bg-admin-bg rounded px-2 py-1 text-xs text-admin-text-primary'
                            />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(block.tableRows ?? []).map((row, rowIdx) => (
                        <tr key={`${block.id}-r-${rowIdx}`}>
                          {row.map((cell, colIdx) => (
                            <td key={`${block.id}-r-${rowIdx}-c-${colIdx}`} className='p-2 border-t border-admin-border'>
                              <input
                                value={cell}
                                onChange={(e) => {
                                  const rows = [...(block.tableRows ?? [])];
                                  rows[rowIdx] = [...rows[rowIdx]];
                                  rows[rowIdx][colIdx] = e.target.value;
                                  updateBlock(index, { tableRows: rows });
                                }}
                                placeholder='Value'
                                className='w-full border border-admin-border bg-admin-bg rounded px-2 py-1 text-xs text-admin-text-primary'
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className='flex flex-wrap gap-2'>
                    <button
                      type='button'
                      onClick={() => {
                        const colCount = Math.max((block.tableHeaders ?? []).length, 1);
                        const rows = [...(block.tableRows ?? []), Array.from({ length: colCount }, () => '')];
                        updateBlock(index, { tableRows: rows });
                      }}
                      className='px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary'
                    >
                      + Add Row
                    </button>
                    <button
                      type='button'
                      onClick={() => {
                        const headers = [...(block.tableHeaders ?? []), ''];
                        const rows = (block.tableRows ?? []).map((row) => [...row, '']);
                        updateBlock(index, { tableHeaders: headers, tableRows: rows });
                      }}
                      className='px-3 py-1.5 text-xs rounded border border-admin-border text-admin-text-secondary'
                    >
                      + Add Column
                    </button>
                  </div>
                </div>
              )}

              {block.type === 'image' && (
                <div className='space-y-3'>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async (e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) await applyUploadedImage(file, block.id);
                    }}
                    className='rounded-lg border-2 border-dashed border-admin-border p-4 text-center text-xs text-admin-text-secondary bg-admin-surface'
                  >
                    Drag and drop image here or use buttons below.
                  </div>

                  <div className='flex items-center gap-2'>
                    <input
                      value={block.url || ''}
                      onChange={(e) => updateBlock(index, { url: e.target.value })}
                      placeholder='Image URL'
                      className='flex-1 border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                    />
                    <button
                      type='button'
                      onClick={() => startUploadForBlock(block.id)}
                      disabled={uploading}
                      className='inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-admin-border text-xs text-admin-text-secondary hover:text-admin-text-primary disabled:opacity-60'
                    >
                      <HiPhotograph size={14} />
                      {uploading ? 'Uploading...' : 'Select Image'}
                    </button>
                  </div>
                  <input
                    value={block.alt || ''}
                    onChange={(e) => updateBlock(index, { alt: e.target.value })}
                    placeholder='Alt text (required for accessibility)'
                    className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  />
                  <input
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(index, { caption: e.target.value })}
                    placeholder='Optional caption'
                    className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  />
                </div>
              )}

              {block.type === 'link' && (
                <div className='space-y-2.5'>
                  <input
                    value={block.text || ''}
                    onChange={(e) => updateBlock(index, { text: e.target.value })}
                    placeholder='Link label (e.g., Browse Quartz Materials)'
                    className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  />
                  <input
                    value={block.url || ''}
                    onChange={(e) => updateBlock(index, { url: e.target.value })}
                    placeholder='Link URL (e.g., /catalog?material=quartz or https://...)'
                    className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  />
                  <input
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(index, { caption: e.target.value })}
                    placeholder='Optional note (e.g., curated quartz collection)'
                    className='w-full border border-admin-border bg-admin-surface rounded-lg px-3 py-2 text-sm text-admin-text-primary'
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <input ref={fileInputRef} type='file' accept='image/*' className='hidden' onChange={handleFileInput} />
    </div>
  );
}
