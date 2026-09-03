type MembersEmptyStateInput = {
  /** 첫 페이지가 아직 없는 상태. `useInfiniteQuery` 의 `isPending`. */
  isPending: boolean;
  /** 지금까지 받아둔 크루원 수. */
  memberCount: number;
};

/**
 * "크루원이 없습니다" 를 그릴지 판정한다.
 *
 * **첫 로딩과 빈 목록을 가른다.** `isFetchingNextPage` 로 막던 때는
 * 첫 요청이 도는 동안(그때는 "다음 페이지"를 받는 게 아니라 false 다) 목록이 비어 있어
 * 빈 상태가 한 번 번쩍이고 나서야 목록이 그려졌다.
 * `isPending` 은 첫 페이지가 아직 없는 상태를 가리키므로 그 깜빡임이 사라진다.
 */
export const shouldShowMembersEmptyState = ({
  isPending,
  memberCount,
}: MembersEmptyStateInput): boolean => !isPending && memberCount === 0;
