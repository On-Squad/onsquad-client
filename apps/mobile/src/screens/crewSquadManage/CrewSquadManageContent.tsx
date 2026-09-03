import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { squadQueries } from '../../entities/squad';
import { CrewSquadManageList } from '../../features/crew/manage/squads/ui/CrewSquadManageList';
import type { RootStackParamList } from '../../navigation/types';

export type CrewSquadManageContentProps = NativeStackScreenProps<RootStackParamList, 'CrewSquadManage'>;

/**
 * 스쿼드 관리 목록의 데이터. 웹 `features/crew/manage/squads/ui/CrewSquadManageList` 의 쿼리 부분이다.
 *
 * **로딩과 빈 목록이 갈린다.** `useSuspenseInfiniteQuery` 라 첫 페이지가 오기 전에는
 * 이 컴포넌트가 아예 그려지지 않고 `Screen` 의 `ScreenLoading` 이 뜬다 —
 * 목록이 빈 채로 한 번 그려져 "아직 스쿼드가 없어요." 가 번쩍이는 일이 없다.
 * 빈 상태 가드 자체는 웹과 똑같이 `squads.length === 0` 하나만 보고 목록 컴포넌트가 판단한다.
 *
 * **`useInfiniteQuery` 를 쓰지 않는 이유가 하나 더 있다.** 그쪽은 `throwOnError` 가 기본 false 라
 * `squad.queries` 가 봉투에서 꺼내 던진 `QueryError` 가 경계까지 올라가지 못하고 삼켜진다.
 * 알림 목록(`NotificationContent`)과 같은 처방이다.
 */
export function CrewSquadManageContent({ route }: CrewSquadManageContentProps) {
  const { crewId } = route.params;

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(
    squadQueries.manageList({ crewId }),
  );

  const squads = data.pages.flatMap((page) => page.data.results);
  const totalCount = data.pages[0]?.data.totalCount ?? 0;
  const totalPages = data.pages[0]?.data.totalPages ?? 0;
  const loadedPages = data.pages.length;

  return (
    <CrewSquadManageList
      squads={squads}
      totalCount={totalCount}
      totalPages={totalPages}
      loadedPages={loadedPages}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      onLoadMore={() => fetchNextPage()}
    />
  );
}
