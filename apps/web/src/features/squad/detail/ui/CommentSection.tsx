'use client';

import { useInfiniteQuery } from '@tanstack/react-query';

import { squadCommentCreateFetch } from '@/entities/squad/api';
import { squadQueries } from '@/entities/squad/api/squad.queries';

import { useApiMutation } from '@/shared/lib/queries';
import { Text } from '@/shared/ui/Text';

import { CommentInput } from './CommentInput';
import { CommentItem } from './CommentItem';

interface CommentSectionProps {
  squadId: number;
}

export const CommentSection = ({ squadId }: CommentSectionProps) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery(squadQueries.comments({ squadId }));
  const comments = data?.pages.flatMap((page) => page.data.results) ?? [];
  const totalPages = data?.pages[0]?.data.totalPages ?? 0;
  const loadedPages = data?.pages.length ?? 0;

  const createMutation = useApiMutation({
    fetcher: squadCommentCreateFetch,
    invalidateKey: [...squadQueries.root(), 'comments', squadId],
  });

  const handleCreate = async (content: string) => {
    await createMutation.mutateAsync({ squadId, content });
  };

  return (
    <div className="mx-0 flex flex-col gap-4 rounded-lg bg-white px-4 py-3">
      <h3 className="h-7 text-500 font-bold leading-130 text-grayscale900">댓글</h3>

      <CommentInput onSubmit={handleCreate} />

      <div className="flex flex-col gap-2">
        {comments.map((comment) => (
          <CommentItem key={comment.id} squadId={squadId} comment={comment} />
        ))}
      </div>

      {/* 크루원 목록의 "더보기" 와 같은 담백한 텍스트 버튼이다. */}
      {hasNextPage && (
        <button
          type="button"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
          className="mx-auto py-2 text-grayscale500 hover:text-grayscale600 disabled:opacity-50"
        >
          <Text.xs>
            댓글 더보기 {loadedPages}/{totalPages}
          </Text.xs>
        </button>
      )}
    </div>
  );
};
