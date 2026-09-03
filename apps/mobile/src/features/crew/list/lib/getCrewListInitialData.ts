import type { CrewListResponseProps } from '../../../../entities/crew/api/crewListGetFetch';

/** `crewQueries.list()` 가 돌려주는 봉투 안쪽. */
type CrewListData = CrewListResponseProps['data'];

/** `crewQueries.infiniteList` 의 queryFn 이 돌려주는 한 페이지와 같은 모양이어야 한다. */
interface CrewListPage {
  data: CrewListData;
  nextPage: number | undefined;
}

export interface CrewListInitialData {
  pages: CrewListPage[];
  pageParams: number[];
}

/** `crewQueries.infiniteList` 의 페이지 크기. 시딩한 페이지도 같은 규칙으로 다음 페이지를 정해야 한다. */
const PAGE_SIZE = 10;

/**
 * 홈이 이미 받아둔 1페이지를 크루 탐색 무한쿼리의 시작 데이터로 만든다.
 *
 * **왜 필요한가.** 홈은 `crewQueries.list()`, 크루 탐색은 `crewQueries.infiniteList()` 를 쓴다.
 * 같은 크루 10개를 보여주지만 **쿼리 키가 서로 달라 캐시를 공유하지 않는다.**
 * 그래서 탭을 옮기면 캐시가 비어 있어 `useSuspenseInfiniteQuery` 가 다시 suspend 하고,
 * 목록이 보이다가 회색 폴백이 한 번 낀 뒤 다시 목록이 나온다(실측).
 * 웹 `CommunityContainer` 는 같은 이유로 `initialData` 를 꽂아 이 깜빡임을 없앤다.
 *
 * **검색 중에는 시딩하지 않는다.** 홈이 받아둔 것은 검색어 없는 1페이지뿐이라,
 * 검색어가 있는데 그걸 꽂으면 엉뚱한 목록이 검색 결과인 척 보인다.
 *
 * 다음 페이지 판정은 `infiniteList` 의 queryFn 과 **같은 규칙**을 쓴다 —
 * 한 페이지를 꽉 채웠으면 다음이 있다고 본다. 여기서만 다르게 세면
 * 시딩된 첫 페이지와 이어받은 두 번째 페이지의 경계가 어긋난다.
 */
export function getCrewListInitialData({
  crewName,
  crewList,
}: {
  crewName: string;
  crewList: CrewListData | undefined;
}): CrewListInitialData | undefined {
  if (crewName || !crewList) return undefined;

  return {
    pages: [
      {
        data: crewList,
        nextPage: crewList.resultsSize === PAGE_SIZE ? 2 : undefined,
      },
    ],
    pageParams: [1],
  };
}
