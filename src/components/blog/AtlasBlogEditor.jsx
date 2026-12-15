'use client';

import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { convertTiptapJsonToBlogBlocks } from '@/lib/blog/mdxClinicalUtils';

function ToolbarButton({ active, disabled, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gcp-primitive"
      style={{
        padding: '0.3rem 0.55rem',
        fontSize: '0.75rem',
        fontWeight: 600,
        borderRadius: '4px',
        border: active ? '1px solid #1a73e8' : '1px solid #dadce0',
        backgroundColor: active ? '#e8f0fe' : '#ffffff',
        color: active ? '#1a73e8' : '#202124',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {label}
    </button>
  );
}

/**
 * AtlasBlogEditor — Tiptap-powered clinical block editor for Admin Journal authoring.
 * Emits `{ json, html, blocks }` so articles remain compatible with Firestore & PDF export.
 */
export default function AtlasBlogEditor({
  initialContent = '',
  placeholder = 'Write evidence-based clinical commentary, protocol summaries, or dosing tables...',
  onChange,
  readOnly = false,
}) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        autolink: true,
      }),
      Placeholder.configure({ placeholder }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: initialContent,
    onUpdate: ({ editor: ed }) => {
      if (!onChange) return;
      const json = ed.getJSON();
      onChange({
        json,
        html: ed.getHTML(),
        blocks: convertTiptapJsonToBlogBlocks(json),
      });
    },
  });

  useEffect(() => {
    if (editor && editor.isEditable !== !readOnly) {
      editor.setEditable(!readOnly);
    }
  }, [editor, readOnly]);

  if (!editor) return null;

  return (
    <div
      className="gcp-card"
      style={{
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: 'var(--gcp-radius-card, 8px)',
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      {!readOnly && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.35rem',
            padding: '0.55rem 0.75rem',
            borderBottom: '1px solid var(--gcp-hairline, #dadce0)',
            backgroundColor: 'var(--m3-surface-container-low, #f8f9fa)',
          }}
        >
          <ToolbarButton
            label="H2"
            active={editor.isActive('heading', { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <ToolbarButton
            label="H3"
            active={editor.isActive('heading', { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          />
          <ToolbarButton
            label="Bold"
            active={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            label="Italic"
            active={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            label="Bullets"
            active={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="Numbered"
            active={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
          <ToolbarButton
            label="Callout"
            active={editor.isActive('blockquote')}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          />
          <ToolbarButton
            label="Table"
            active={editor.isActive('table')}
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
          />
          <ToolbarButton
            label="Undo"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          />
          <ToolbarButton
            label="Redo"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          />
        </div>
      )}

      <div style={{ padding: '1rem 1.25rem', minHeight: '260px', fontSize: '0.95rem', lineHeight: 1.6 }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
