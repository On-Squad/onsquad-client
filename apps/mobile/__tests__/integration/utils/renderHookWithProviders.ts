import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { type ReactNode, createElement } from 'react';

/**
 * 테스트용 QueryClient.
 *
 * **재시도를 양쪽 다 끈다.** 실패 케이스를 재현하는 테스트에서 기본값(3회)이 살아 있으면
 * 같은 요청이 세 번 나가 느려지거나 타임아웃된다. 지금까지 파일마다 이 옵션을 손으로 적었고,
 * `mutations` 를 빠뜨린 파일이 실제로 있었다 — 그 파일만 조용히 3배 느렸다.
 *
 * `gcTime` 은 건드리지 않는다. 한 번의 `renderHook` 안에서 캐시가 살아 있는 것을 전제로
 * 재조회 횟수를 세는 테스트가 있어서, 0 으로 만들면 그 계산이 달라진다.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

interface RenderHookWithProvidersOptions<TProps> {
  /**
   * 이미 만들어 둔 QueryClient. 렌더 전에 캐시를 심어두거나
   * 여러 훅이 같은 캐시를 보게 할 때 넘긴다. 없으면 새로 만든다.
   */
  queryClient?: QueryClient;

  /**
   * 훅에 넘길 첫 props. `rerender({ ... })` 로 바꿔 가며 입력이 바뀔 때의 동작을 본다.
   *
   * **`renderHook` 에 그대로 넘긴다.** 이 자리를 비워두면 props 를 쓰는 테스트가
   * 값을 클로저로 우회하게 되고, 그러면 "무엇이 바뀌어서 다시 조회되는가" 가 코드에서 사라진다.
   */
  initialProps?: TProps;
}

/**
 * 쿼리 경계를 세우고 훅을 렌더한다. RN 통합테스트의 공통 진입점이다.
 *
 * **`render` 가 아니라 `renderHook` 인 이유** — 이 앱은 vitest 에서 컴포넌트를 렌더할 수 없다.
 * RN 0.86 소스가 Flow 라 esbuild 가 파싱하지 못한다(`vitest.config.mts` 참조).
 * 화면 검증은 에뮬레이터 실측이 맡고, 여기서는 훅과 순수 함수만 다룬다.
 *
 * `queryClient` 를 함께 돌려주므로 테스트가 캐시를 직접 들여다볼 수 있다.
 *
 * ```ts
 * const { result } = renderHookWithProviders(() => useInfiniteQuery(crewQueries.members({ crewId: 1 })));
 * await waitFor(() => expect(result.current.isSuccess).toBe(true));
 *
 * // 입력이 바뀔 때의 동작을 볼 때
 * const { rerender } = renderHookWithProviders(
 *   ({ crewId }: { crewId: number }) => useQuery(crewQueries.announceList({ crewId })),
 *   { initialProps: { crewId: 42 } },
 * );
 * rerender({ crewId: 7 });
 * ```
 */
export function renderHookWithProviders<TResult, TProps = void>(
  hook: (props: TProps) => TResult,
  { queryClient = createTestQueryClient(), initialProps }: RenderHookWithProvidersOptions<TProps> = {},
) {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);

  return { queryClient, ...renderHook(hook, { wrapper, initialProps }) };
}
