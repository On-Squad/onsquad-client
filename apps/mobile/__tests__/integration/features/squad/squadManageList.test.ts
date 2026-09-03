import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { type ReactNode, createElement } from 'react';
import { describe, expect, it } from 'vitest';

import { squadQueries } from '../../../../src/entities/squad';
import { server } from '../../../setup/msw/server';

const BASE = 'http://localhost:8080/api';

const createWrapper = (queryClient: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };

const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

/**
 * 실제 응답 봉투의 모양. 성공이면 `data`, 실패면 `error` 가 온다 — **둘 다 선택적이다.**
 * 이렇게 두지 않으면 MSW 리졸버가 첫 분기로 반환 타입을 굳혀 성공/실패를 한 핸들러에 못 담는다.
 */
interface SquadManageEnvelope {
  status: number;
  success: boolean;
  error?: { code: string; message: string };
  data?: {
    size: number;
    page: number;
    totalPages: number;
    totalCount: number;
    resultsSize: number;
    results: unknown[];
  };
}

const squad = (id: number) => ({
  states: { isLeader: id % 2 === 1, canDestroy: false },
  id,
  title: `스쿼드 ${id}`,
  capacity: 10,
  remain: 3,
  categories: ['풋살'],
  leader: { id: 100 + id, nickname: `리더${id}`, introduce: '', mbti: '' },
});

/**
 * 크루 스쿼드 관리 목록 API 는 서버가 **1-based** 다 — `page=1` 이 첫 페이지, `page=2` 가 두 번째다.
 * 서버는 `page<1` 을 첫 페이지로 clamp 한다(`JpaConfig.setOneIndexedParameters(true)`, 실측) —
 * 그래서 **`page=0` 요청도 `page=1` 과 같은 첫 페이지를 반환해야 한다.** 이 clamp 를 재현해야
 * `initialPageParam` 이 실수로 0 으로 되돌아갔을 때 첫 페이지가 두 번 실리는 회귀를 잡을 수 있다.
 */
const serveOneIndexedPages = (total: number) => {
  const all = Array.from({ length: total }, (_, index) => squad(index + 1));
  /** 실제로 요청된 page 번호를 순서대로 기록한다 — clamp 되기 전의 원본 값이다. */
  const requestedPages: number[] = [];

  server.use(
    http.get(`${BASE}/crews/:crewId/squads/manage`, ({ request }) => {
      const url = new URL(request.url);
      const page = Number(url.searchParams.get('page'));
      const size = Number(url.searchParams.get('size'));
      // 서버의 clamp 재현: page<1 은 첫 페이지(1)로 취급한다.
      const effectivePage = Math.max(page, 1);
      const results = all.slice((effectivePage - 1) * size, (effectivePage - 1) * size + size);

      requestedPages.push(page);

      return HttpResponse.json<SquadManageEnvelope>({
        status: 200,
        success: true,
        data: {
          size,
          page: effectivePage,
          totalPages: Math.ceil(total / size),
          totalCount: total,
          resultsSize: results.length,
          results,
        },
      });
    }),
  );

  return requestedPages;
};

/**
 * 백엔드는 도메인 실패도 **HTTP 200** 으로 내려준다. 실패는 본문 봉투에만 있다 —
 * `response.ok` 로는 걸러지지 않는다.
 */
const serveEnvelopeFailure = (code: string, message: string) => {
  server.use(
    http.get(`${BASE}/crews/:crewId/squads/manage`, () =>
      HttpResponse.json<SquadManageEnvelope>({ status: 400, success: false, error: { code, message } }, { status: 200 }),
    ),
  );
};

describe('스쿼드 관리 목록을 받을 때', () => {
  it('요청은 1페이지부터 시작하고, 한 페이지가 꽉 차면 다음 페이지가 있다고 본다', async () => {
    // 스쿼드 8개 · 페이지당 5개 → 1페이지 5개, 2페이지 3개.
    serveOneIndexedPages(8);

    const { result } = renderHook(() => useInfiniteQuery(squadQueries.manageList({ crewId: 1 })), {
      wrapper: createWrapper(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // 1페이지부터 시작하지 않으면 여기서 id 1~5 가 아니라 다른 항목이 온다.
    expect(result.current.data?.pages[0].data.results.map((item) => item.id)).toEqual([1, 2, 3, 4, 5]);
    expect(result.current.hasNextPage).toBe(true);

    const next = await result.current.fetchNextPage();
    const ids = (next.data?.pages ?? []).flatMap((page) => page.data.results.map((item) => item.id));

    expect(ids).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // 같은 스쿼드가 두 번 실리지 않는다 — initialPageParam 이 0 으로 되돌아가면
    // page=0 요청이 page=1 과 같은 첫 페이지를 또 받아 여기서 중복이 생긴다.
    expect(new Set(ids).size).toBe(ids.length);
    // 마지막 페이지는 5개를 못 채웠으니 더보기가 사라져야 한다.
    expect(next.hasNextPage).toBe(false);
  });

  it('키는 웹과 같은 [squad, manageList, crewId, size] 다 — 두 앱이 같은 캐시 규약을 쓴다', () => {
    expect(squadQueries.manageList({ crewId: 7 }).queryKey).toEqual(['squad', 'manageList', 7, 5]);
  });

  it('HTTP 200 으로 온 에러 봉투를 삼키지 않고 경계까지 던진다', async () => {
    serveEnvelopeFailure('CRM001', '사용자가 크루에 속해있지 않습니다.');

    const { result } = renderHook(() => useInfiniteQuery(squadQueries.manageList({ crewId: 1 })), {
      wrapper: createWrapper(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    // 봉투를 안 보고 `res.data.data.resultsSize` 를 읽으면 TypeError 가 난다 —
    // 그건 ErrorHandlingWrapper 의 폴백이 아니라 빨간 화면이다.
    expect(result.current.error).not.toBeInstanceOf(TypeError);
    expect(result.current.error?.message).toBe('사용자가 크루에 속해있지 않습니다.');
  });
});

/**
 * 더보기가 **어디서 끝나는가**. 웹 `CrewSquadManageList` 는 `hasNextPage` 일 때만 버튼을 그리므로,
 * `getNextPageParam` 의 경계가 곧 버튼이 사라지는 시점이다.
 *
 * 기준은 `totalCount` 가 아니라 **마지막 페이지가 꽉 찼는가**(`resultsSize === size`) 다.
 * 그래서 개수가 size 의 배수면 빈 페이지를 한 번 더 받고서야 끝난다 — 웹과 같은 동작이고,
 * 이번 배치에서 고치지 않기로 한 지점이다.
 */
describe('더보기 경계', () => {
  it('총 7건이면 한 번 더 받고 끝난다 — 2페이지가 5개를 못 채우므로 더보기가 사라진다', async () => {
    const requestedPages = serveOneIndexedPages(7);

    const { result } = renderHook(() => useInfiniteQuery(squadQueries.manageList({ crewId: 1 })), {
      wrapper: createWrapper(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);

    const next = await result.current.fetchNextPage();

    expect(next.data?.pages.map((page) => page.data.resultsSize)).toEqual([5, 2]);
    expect(next.hasNextPage).toBe(false);
    // 끝난 뒤에 한 번 더 긁지 않는다. 1-based 로 1,2 만 부른다.
    expect(requestedPages).toEqual([1, 2]);
  });

  it('총 10건이면 2페이지를 다 받고도 더보기가 남고, 빈 3페이지를 받고서야 사라진다', async () => {
    const requestedPages = serveOneIndexedPages(10);

    const { result } = renderHook(() => useInfiniteQuery(squadQueries.manageList({ crewId: 1 })), {
      wrapper: createWrapper(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const second = await result.current.fetchNextPage();

    // 10건을 다 실었지만 마지막 페이지가 꽉 찼다 — 웹과 똑같이 더보기가 남는다.
    expect(second.data?.pages.flatMap((page) => page.data.results.map((item) => item.id))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(second.hasNextPage).toBe(true);

    const third = await result.current.fetchNextPage();

    expect(third.data?.pages.map((page) => page.data.resultsSize)).toEqual([5, 5, 0]);
    expect(third.hasNextPage).toBe(false);
    expect(requestedPages).toEqual([1, 2, 3]);
  });
});
