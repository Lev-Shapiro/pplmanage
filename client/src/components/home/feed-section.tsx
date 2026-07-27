'use client';

import { useTranslations } from 'next-intl';
import { usePostsControllerFindAll } from '@/api/posts/posts';
import { PostCard } from './post-card';

export function FeedSection() {
  const t = useTranslations('Home');
  const postsQuery = usePostsControllerFindAll();
  const posts = postsQuery.data?.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      {posts.length === 0 ? (
        <p className="text-[13px] text-muted">{t('feedEmpty')}</p>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
