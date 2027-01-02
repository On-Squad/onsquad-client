import { infiniteQueryOptions } from '@tanstack/react-query';

import {
  categoriesGetFetch,
  crewSquadListGetFetch,
  crewSquadManageListGetFetch,
  squadCommentListGetFetch,
  squadDetailGetFetch,
  squadMemberListGetFetch,
  squadReplyListGetFetch,
  squadRequestListGetFetch,
} from '@/entities/squad/api';

import { makeQueryOptions } from '@/shared/lib/queries/makeQueryOptions';

export const squadQueries = {
  root: () => ['squad'],

  detail: ({ squadId }: { squadId: number }) =>
    makeQueryOptions([...squadQueries.root(), 'detail', squadId], () => squadDetailGetFetch({ squadId })),

  crewList: ({ crewId, category, page, size }: { crewId: number; category?: string; page?: number; size?: number }) =>
    makeQueryOptions([...squadQueries.root(), 'crewList', crewId, category, page, size], () =>
      crewSquadListGetFetch({ crewId, category, page, size }),
    ),

  requests: ({ squadId, page, size }: { squadId: number; page?: number; size?: number }) =>
    makeQueryOptions([...squadQueries.root(), 'requests', squadId, page, size], () =>
      squadRequestListGetFetch({ squadId, page, size }),
    ),

  members: ({ squadId, page, size }: { squadId: number; page?: number; size?: number }) =>
    makeQueryOptions([...squadQueries.root(), 'members', squadId, page, size], () =>
      squadMemberListGetFetch({ squadId, page, size }),
    ),

  manageList: ({ crewId, size = 5 }: { crewId: number; size?: number }) =>
    infiniteQueryOptions({
      queryKey: [...squadQueries.root(), 'manageList', crewId, size],
      queryFn: async ({ pageParam }) => {
        const res = await crewSquadManageListGetFetch({ crewId, size, page: pageParam });
        return {
          data: res.data.data,
          nextPage: res.data.data.resultsSize === size ? pageParam + 1 : undefined,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
      initialPageParam: 1,
    }),

  comments: ({ squadId, size = 10 }: { squadId: number; size?: number }) =>
    infiniteQueryOptions({
      queryKey: [...squadQueries.root(), 'comments', squadId, 'list', size],
      queryFn: async ({ pageParam }) => {
        const res = await squadCommentListGetFetch({ squadId, size, page: pageParam });
        return {
          data: res.data.data,
          nextPage: res.data.data.resultsSize === size ? pageParam + 1 : undefined,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
      initialPageParam: 1,
    }),

  /** 댓글 수정/삭제 시 함께 무효화되도록 comments 키 하위에 둔다. */
  replies: ({ squadId, parentId, size = 10 }: { squadId: number; parentId: number; size?: number }) =>
    infiniteQueryOptions({
      queryKey: [...squadQueries.root(), 'comments', squadId, 'replies', parentId, size],
      queryFn: async ({ pageParam }) => {
        const res = await squadReplyListGetFetch({ squadId, parentId, size, page: pageParam });
        return {
          data: res.data.data,
          nextPage: res.data.data.resultsSize === size ? pageParam + 1 : undefined,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
      initialPageParam: 1,
    }),
};

export const categoryQueries = {
  list: () => makeQueryOptions(['category'], () => categoriesGetFetch()),
};
