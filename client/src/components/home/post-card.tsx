'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SmilePlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PostDto } from '@/api/model';
import { getPostsControllerFindAllQueryKey, usePostsControllerToggleReaction } from '@/api/posts/posts';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Popover } from '@/components/ui/popover';
import { cn } from '@/shared/cn';
import { useRelativeTime } from '@/shared/relative-time';

const REACTION_EMOJIS = ['👍', '🎉', '❤️', '😂', '👏'];

export interface PostCardProps {
  post: PostDto;
}

export function PostCard({ post }: PostCardProps) {
  const t = useTranslations('Home');
  const queryClient = useQueryClient();
  const [pickerOpen, setPickerOpen] = useState(false);
  const relativeTime = useRelativeTime(post.publishedAt);

  const toggleReaction = usePostsControllerToggleReaction({
    mutation: {
      onSuccess: () => {
        setPickerOpen(false);
        void queryClient.invalidateQueries({ queryKey: getPostsControllerFindAllQueryKey() });
      },
    },
  });

  function toggle(emoji: string) {
    toggleReaction.mutate({ id: post.id, data: { emoji } });
  }

  return (
    <Card data-testid="post-card">
      <div className="flex items-center gap-3 rounded-t-card border-b border-border bg-canvas/40 px-4 py-3">
        <Avatar name={post.author.fullName} src={post.author.avatarUrl} size={40} />
        <div className="flex flex-col">
          <span className="text-[15px] font-bold text-ink">{post.author.fullName}</span>
          <span className="text-[12px] text-muted">
            {relativeTime ? `${post.author.jobTitle} · ${relativeTime}` : post.author.jobTitle}
          </span>
        </div>
      </div>
      <CardBody className="flex flex-col gap-3">
        <h3 className="text-lg font-bold text-ink">{post.title}</h3>
        <div
          className="flex flex-col gap-2 text-sm text-ink [&_a]:text-link [&_a]:underline [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: post.bodyHtml }}
        />
        <div className="flex flex-wrap items-center gap-2">
          {post.reactions.map((reaction) => (
            <button
              key={reaction.emoji}
              type="button"
              onClick={() => toggle(reaction.emoji)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[12px] font-semibold text-ink',
                reaction.reactedByMe && 'border-border-strong bg-primary/20',
              )}
            >
              {reaction.emoji} {reaction.count}
            </button>
          ))}
          <Popover
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            trigger={
              <Button variant="ghost" size="sm" icon={SmilePlus} onClick={() => setPickerOpen((value) => !value)}>
                {t('addReaction')}
              </Button>
            }
          >
            <div className="flex gap-1 p-2">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => toggle(emoji)}
                  className="rounded-md p-1 text-lg hover:bg-canvas"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </Popover>
        </div>
      </CardBody>
    </Card>
  );
}
