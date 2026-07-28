'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import Image from '@tiptap/extension-image';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  Palette,
  Link as LinkIcon,
  Image as ImageIcon,
  Paperclip,
  Video,
  Smile,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/cn';
import { Popover } from '@/components/ui/popover';

export type RichTextToolbarButtonKey =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'bulletList'
  | 'textColor'
  | 'link'
  | 'image'
  | 'file'
  | 'video'
  | 'emoji';

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  hint?: string;
  toolbarButtons?: RichTextToolbarButtonKey[];
  toolbarPlacement?: 'top' | 'bottom';
  ariaLabel?: string;
  editorTestId?: string;
  placeholder?: string;
  showDescriptionLabel?: boolean;
  onEditorReady?: (editor: Editor | null) => void;
}

const DEFAULT_TOOLBAR_BUTTONS: RichTextToolbarButtonKey[] = [
  'bold',
  'italic',
  'underline',
  'bulletList',
  'textColor',
  'link',
  'image',
  'file',
  'video',
  'emoji',
];

const TEXT_COLORS = ['#000f30', '#f0562f', '#f59e0b', '#14b8a6', '#4a78f0', '#8b5cf6'];

const EMOJIS = ['😀', '😂', '😍', '👍', '🎉', '🙏', '🔥', '❤️', '😢', '👏'];

type MenuKey = 'color' | 'link' | 'file' | 'video' | 'emoji';

interface ToolbarButtonProps {
  label: string;
  icon: typeof Bold;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({ label, icon: Icon, active, disabled, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-canvas disabled:pointer-events-none disabled:opacity-50',
        active && 'bg-primary/20 text-ink',
      )}
    >
      <Icon size={15} aria-hidden="true" />
    </button>
  );
}

interface UrlPopoverProps {
  label: string;
  icon: typeof Bold;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeholder: string;
  insertLabel: string;
  disabled?: boolean;
  onSubmit: (url: string) => void;
}

function UrlPopover({ label, icon, open, onOpenChange, placeholder, insertLabel, disabled, onSubmit }: UrlPopoverProps) {
  const [url, setUrl] = useState('');

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <ToolbarButton label={label} icon={icon} disabled={disabled} onClick={() => onOpenChange(!open)} />
      }
    >
      <form
        className="flex items-center gap-2 p-2"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = url.trim();
          if (!trimmed) return;
          onSubmit(trimmed);
          setUrl('');
          onOpenChange(false);
        }}
      >
        <input
          type="text"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder={placeholder}
          className="w-48 rounded-md border border-border bg-field px-2 py-1 text-sm text-ink outline-none"
        />
        <button type="submit" className="shrink-0 rounded-[4px] bg-primary px-2 py-1 text-[12px] font-semibold text-ink">
          {insertLabel}
        </button>
      </form>
    </Popover>
  );
}

function insertLinkedText(editor: Editor | null, url: string) {
  if (!editor) return;
  editor
    .chain()
    .focus()
    .insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] })
    .run();
}

interface ToolbarProps {
  editor: Editor | null;
  t: ReturnType<typeof useTranslations>;
  buttons: RichTextToolbarButtonKey[];
  placement: 'top' | 'bottom';
}

function Toolbar({ editor, t, buttons, placement }: ToolbarProps) {
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  function toggleMenu(key: MenuKey) {
    setOpenMenu((current) => (current === key ? null : key));
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        editor?.chain().focus().setImage({ src: result }).run();
      }
    };
    reader.readAsDataURL(file);
  }

  const showButton = (key: RichTextToolbarButtonKey) => buttons.includes(key);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-0.5 px-2 py-1.5',
        placement === 'top' ? 'border-b border-border' : 'border-t border-border',
      )}
    >
      {showButton('bold') && (
        <ToolbarButton
          label={t('newTaskToolbarBold')}
          icon={Bold}
          active={editor?.isActive('bold') ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        />
      )}
      {showButton('italic') && (
        <ToolbarButton
          label={t('newTaskToolbarItalic')}
          icon={Italic}
          active={editor?.isActive('italic') ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        />
      )}
      {showButton('underline') && (
        <ToolbarButton
          label={t('newTaskToolbarUnderline')}
          icon={UnderlineIcon}
          active={editor?.isActive('underline') ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        />
      )}
      {showButton('bulletList') && (
        <ToolbarButton
          label={t('newTaskToolbarBulletList')}
          icon={List}
          active={editor?.isActive('bulletList') ?? false}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        />
      )}

      {showButton('textColor') && (
        <Popover
          open={openMenu === 'color'}
          onOpenChange={(next) => setOpenMenu(next ? 'color' : null)}
          trigger={<ToolbarButton label={t('newTaskToolbarTextColor')} icon={Palette} disabled={!editor} onClick={() => toggleMenu('color')} />}
        >
          <div className="flex items-center gap-1.5 p-2">
            {TEXT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                onClick={() => {
                  editor?.chain().focus().setColor(color).run();
                  setOpenMenu(null);
                }}
                className="h-5 w-5 rounded-full border border-border-strong"
                style={{ backgroundColor: color }}
              />
            ))}
            <button
              type="button"
              title={t('newTaskToolbarColorDefault')}
              aria-label={t('newTaskToolbarColorDefault')}
              onClick={() => {
                editor?.chain().focus().unsetColor().run();
                setOpenMenu(null);
              }}
              className="flex h-5 w-5 items-center justify-center rounded-full border border-border-strong text-muted"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </div>
        </Popover>
      )}

      {showButton('link') && (
        <UrlPopover
          label={t('newTaskToolbarLink')}
          icon={LinkIcon}
          disabled={!editor}
          open={openMenu === 'link'}
          onOpenChange={(next) => setOpenMenu(next ? 'link' : null)}
          placeholder={t('newTaskUrlPlaceholder')}
          insertLabel={t('newTaskInsert')}
          onSubmit={(url) => {
            if (!editor) return;
            if (editor.state.selection.empty) {
              insertLinkedText(editor, url);
            } else {
              editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
            }
          }}
        />
      )}

      {showButton('image') && (
        <>
          <ToolbarButton label={t('newTaskToolbarImage')} icon={ImageIcon} disabled={!editor} onClick={() => imageInputRef.current?.click()} />
          <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
        </>
      )}

      {showButton('file') && (
        <UrlPopover
          label={t('newTaskToolbarFile')}
          icon={Paperclip}
          disabled={!editor}
          open={openMenu === 'file'}
          onOpenChange={(next) => setOpenMenu(next ? 'file' : null)}
          placeholder={t('newTaskUrlPlaceholder')}
          insertLabel={t('newTaskInsert')}
          onSubmit={(url) => insertLinkedText(editor, url)}
        />
      )}

      {showButton('video') && (
        <UrlPopover
          label={t('newTaskToolbarVideo')}
          icon={Video}
          disabled={!editor}
          open={openMenu === 'video'}
          onOpenChange={(next) => setOpenMenu(next ? 'video' : null)}
          placeholder={t('newTaskUrlPlaceholder')}
          insertLabel={t('newTaskInsert')}
          onSubmit={(url) => insertLinkedText(editor, url)}
        />
      )}

      {showButton('emoji') && (
        <Popover
          open={openMenu === 'emoji'}
          onOpenChange={(next) => setOpenMenu(next ? 'emoji' : null)}
          trigger={<ToolbarButton label={t('newTaskToolbarEmoji')} icon={Smile} disabled={!editor} onClick={() => toggleMenu('emoji')} />}
        >
          <div className="grid grid-cols-5 gap-1 p-2">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  editor?.chain().focus().insertContent(emoji).run();
                  setOpenMenu(null);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-[4px] text-base hover:bg-canvas"
              >
                {emoji}
              </button>
            ))}
          </div>
        </Popover>
      )}
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  hint,
  toolbarButtons = DEFAULT_TOOLBAR_BUTTONS,
  toolbarPlacement = 'top',
  ariaLabel,
  editorTestId,
  placeholder,
  showDescriptionLabel = true,
  onEditorReady,
}: RichTextEditorProps) {
  const t = useTranslations('Tasks');

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: false } }),
      TextStyle,
      Color,
      Image.configure({ allowBase64: true }),
    ],
    content: value,
    editorProps: {
      attributes: {
        'aria-label': ariaLabel ?? t('newTaskDescriptionLabel'),
        class: 'min-h-[100px] px-3 py-2 text-sm text-ink outline-none',
        ...(editorTestId ? { 'data-testid': editorTestId } : {}),
      },
    },
    onUpdate: ({ editor: updatedEditor }) => onChange(updatedEditor.getHTML()),
  });

  useEffect(() => {
    onEditorReady?.(editor);
  }, [editor, onEditorReady]);

  const toolbar = <Toolbar editor={editor} t={t} buttons={toolbarButtons} placement={toolbarPlacement} />;
  const isEmpty = editor?.isEmpty ?? true;

  return (
    <div className="flex w-full flex-col gap-1">
      {showDescriptionLabel && (
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-muted">{t('newTaskDescriptionLabel')}</span>
          {hint && <span className="text-[11px] text-muted">{hint}</span>}
        </div>
      )}
      <div className="w-full overflow-hidden rounded-md border border-border bg-field">
        {toolbarPlacement === 'top' && toolbar}
        {placeholder ? (
          <div className="relative">
            <EditorContent editor={editor} />
            {isEmpty && (
              <span className="pointer-events-none absolute left-3 top-2 text-sm text-muted">{placeholder}</span>
            )}
          </div>
        ) : (
          <EditorContent editor={editor} />
        )}
        {toolbarPlacement === 'bottom' && toolbar}
      </div>
    </div>
  );
}
