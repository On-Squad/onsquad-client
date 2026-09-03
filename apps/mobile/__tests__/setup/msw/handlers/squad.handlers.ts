import { HttpResponse, http } from 'msw';

const BASE = 'http://localhost:8080/api';

/**
 * **성공 경로만 둔다.** 실패·빈 결과는 각 테스트가 `server.use()` 로 덮는다.
 * `vitest.setup` 이 `onUnhandledRequest: 'error'` 라 기본 핸들러가 없으면
 * 스쿼드 관리 목록을 건드리는 테스트가 요청 단계에서 먼저 죽는다.
 */
export const squadHandlers = [
  http.get(`${BASE}/crews/:crewId/squads/manage`, () =>
    HttpResponse.json({
      status: 200,
      success: true,
      data: {
        size: 5,
        page: 1,
        totalPages: 0,
        totalCount: 0,
        resultsSize: 0,
        results: [],
      },
    }),
  ),
];
