'use client';

import { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { RichTextEditor, type RichTextToolbarButtonKey } from './rich-text-editor';

const COMMENT_TOOLBAR_BUTTONS: RichTextToolbarButtonKey[] = [
  'bold',
  'italic',
  'underline',
  'bulletList',
  'link',
  'file',
  'emoji',
];

export interface TaskCommentComposerProps {
  onSubmit: (bodyHtml: string) => Promise<unknown>;
  isSubmitting: boolean;
}

export function TaskCommentComposer({ onSubmit, isSubmitting }: TaskCommentComposerProps) {
  const t = useTranslations('Tasks');
  const [commentHtml, setCommentHtml] = useState('');
  const editorRef = useRef<Editor | null>(null);

  function handleSubmit() {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.getText().trim().length === 0) return;

    void onSubmit(editor.getHTML()).then(() => {
      editor.commands.clearContent();
      setCommentHtml('');
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <RichTextEditor
        value={commentHtml}
        onChange={setCommentHtml}
        onEditorReady={(editor) => {
          editorRef.current = editor;
        }}
        toolbarButtons={COMMENT_TOOLBAR_BUTTONS}
        toolbarPlacement="bottom"
        ariaLabel={t('commentLabel')}
        editorTestId="task-detail-comment-input"
        placeholder={t('commentPlaceholder')}
        showDescriptionLabel={false}
      />
      <div className="flex justify-end">
        <Button type="button" variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
          {t('commentSubmit')}
        </Button>
      </div>
    </div>
  );
}
