import type { SquadManageListItem } from '../../../../../entities/squad';

interface SquadManageListSource {
  /** 지금까지 받아둔 스쿼드 전부(모든 페이지를 편 것). */
  squads: SquadManageListItem[];
  /** 봉투가 준 전체 개수. 카운트 행에 쓴다. */
  totalCount: number;
}

/**
 * 스쿼드 관리 목록이 그릴 화면. **빈 화면에는 카운트가 아예 없다** —
 * 컴포넌트가 실수로 카운트 행을 그리려 해도 꺼낼 값이 없다.
 */
export type SquadManageListView =
  | { kind: 'empty' }
  | { kind: 'list'; squads: SquadManageListItem[]; totalCount: number };

/**
 * 빈 화면과 목록 화면을 가른다.
 *
 * 웹 `features/crew/manage/squads/ui/CrewSquadManageList` 의 early return 을 그대로 옮겼다 —
 * 기준은 **받아둔 스쿼드가 있느냐** 하나다. `totalCount` 나 마지막 페이지의 크기를 보지 않는다.
 * 개수가 페이지 크기의 배수면 빈 페이지가 한 번 더 붙는데, 그때 목록이 빈 화면으로
 * 뒤집히면 안 된다.
 *
 * 첫 로딩은 여기서 가르지 않는다. `CrewSquadManageContent` 가 `useSuspenseInfiniteQuery` 라
 * 첫 페이지가 오기 전에는 목록이 그려지지 않고 `Screen` 의 로딩이 뜬다 —
 * 크루원 목록(`shouldShowMembersEmptyState`)이 `isPending` 을 봐야 했던 것과 다른 점이다.
 */
export const resolveSquadManageListView = ({
  squads,
  totalCount,
}: SquadManageListSource): SquadManageListView =>
  squads.length === 0 ? { kind: 'empty' } : { kind: 'list', squads, totalCount };
