import { infiniteQueryOptions } from '@tanstack/react-query';

import type { ApiResponse } from '../../../shared/api/common';
import { QueryError } from '../../../shared/lib/queries/makeQueryOptions';
import { type CrewSquadManageListResponseProps, crewSquadManageListGetFetch } from './crewSquadManageListGetFetch';

/**
 * 응답 봉투를 벗긴다.
 *
 * **백엔드는 인증·도메인 실패도 HTTP 200 으로 내려준다.** 실패한 응답에는 `data` 가 아예 없어서,
 * 벗기지 않고 `res.data.data.resultsSize` 를 읽으면 TypeError 가 난다 —
 * 화면에는 오류 폴백이 아니라 빨간 화면이 뜬다. 웹 `squad.queries.ts` 는 아직 이 검사가 없다.
 *
 * 던진 에러는 `ErrorHandlingWrapper` 의 경계가 받아 폴백을 그린다.
 * `makeQueryOptions` 가 하는 일과 같지만 그 헬퍼는 `queryOptions` 전용이라
 * 무한쿼리에는 쓸 수 없어 여기서 직접 한다 — `notification.queries.ts` 와 같은 처방이다.
 */
const unwrap = (res: ApiResponse<CrewSquadManageListResponseProps>) => {
  if (res.data.error) {
    throw new QueryError(res.data.error.code, res.data.error.message);
  }

  return res.data.data;
};

/**
 * 스쿼드 쿼리 팩토리.
 *
 * **웹에 있는 것을 다 옮기지 않는다.** 지금 이관한 화면(스쿼드 관리 목록)이 쓰는 `manageList` 만 둔다.
 * 키는 웹과 완전히 같다 — 두 앱이 같은 캐시 규약을 쓴다.
 */
export const squadQueries = {
  root: () => ['squad'],

  /**
   * 스쿼드 관리 목록 (무한스크롤).
   *
   * **`initialPageParam` 은 1이다.** 서버가 one-indexed 라 page=0 과 page=1 이
   * 같은 첫 페이지를 반환한다(실측). 0 으로 시작하면 더보기가 1페이지를 다시 받아
   * 같은 스쿼드가 두 번 들어가고, `resultsSize === size` 가 계속 참이라
   * 버튼도 사라지지 않는다. 크루원 목록과 같은 처방이다.
   */
  manageList: ({ crewId, size = 5 }: { crewId: number; size?: number }) =>
    infiniteQueryOptions({
      queryKey: [...squadQueries.root(), 'manageList', crewId, size],
      queryFn: async ({ pageParam }) => {
        const data = unwrap(await crewSquadManageListGetFetch({ crewId, size, page: pageParam }));

        return {
          data,
          nextPage: data.resultsSize === size ? pageParam + 1 : undefined,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextPage,
      initialPageParam: 1,
    }),
};
