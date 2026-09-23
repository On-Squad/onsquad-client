import { type ReactElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type RenderOptions, render, renderHook } from '@testing-library/react';
import { OverlayProvider } from 'overlay-kit';

/**
 * 테스트용 QueryClient.
 *
 * **앱의 `getQueryClient()` 를 쓰지 않는다.** 그건 브라우저에서 싱글턴이라
 * 테스트끼리 캐시를 공유하게 되고, 앞 테스트가 심어둔 값 때문에 뒤 테스트가
 * 요청을 아예 보내지 않는 일이 생긴다.
 *
 * 재시도를 양쪽 다 끈다 — 실패 케이스가 기본값(3회)으로 세 번 나가면 느려지고 타임아웃된다.
 * `gcTime: 0` 은 렌더가 끝나면 캐시를 즉시 버려, 같은 파일의 다음 테스트로 값이 새지 않게 한다.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProvidersOptions {
  /**
   * 이미 만들어 둔 QueryClient. 렌더 전에 캐시를 심어두거나
   * 여러 렌더가 같은 캐시를 보게 할 때 넘긴다. 없으면 새로 만든다.
   *
   * **쿼리 훅과 뮤테이션 훅이 서로를 봐야 하면 반드시 같은 것을 넘긴다.**
   * 각자 새로 만들면 invalidate 가 상대의 캐시에 닿지 않아, 재조회를 세는 단언이
   * 아무것도 검증하지 못한 채 통과한다.
   */
  queryClient?: QueryClient;
}

/**
 * 앱이 실제로 세우는 경계 중 **잎 컴포넌트가 없으면 못 도는 것**만 세운다.
 *
 * - `QueryClientProvider` — `RootLayout` 의 `QueryProvider` 에 대응
 * - `OverlayProvider` — `RootLayout` 이 세운다. `overlay.open` 을 부르는 컴포넌트가 이것 없이는 터진다
 *
 * 나머지(`next/navigation`, `next-auth/react`, `next/image`, `next-view-transitions`)는
 * `__tests__/vitest.setup.tsx` 가 **전역으로 mock** 한다. 여기서 또 감싸지 않는다 —
 * 같은 것을 두 곳에서 세우면 어느 쪽이 이겼는지 읽을 수 없게 된다.
 */
function createWrapperComponent(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <OverlayProvider>{children}</OverlayProvider>
      </QueryClientProvider>
    );
  };
}

/**
 * 컴포넌트를 앱과 같은 경계 안에서 렌더한다.
 *
 * `@tanstack/react-query` 를 통째로 `vi.mock` 하는 대신 **진짜 쿼리 클라이언트**를 세운다.
 * 모듈을 갈아끼우면 쿼리 키가 틀려도, 무효화가 빠져도 테스트가 초록불이다.
 *
 * `queryClient` 를 함께 돌려주므로 렌더 전에 값을 심거나 렌더 후 캐시를 단언할 수 있다.
 *
 * ```tsx
 * const { queryClient } = renderWithProviders(<CrewManageList crewId={3} />);
 * ```
 */
export function renderWithProviders(
  ui: ReactElement,
  { queryClient = createTestQueryClient(), ...renderOptions }: ProvidersOptions & Omit<RenderOptions, 'wrapper'> = {},
) {
  return {
    queryClient,
    ...render(ui, { wrapper: createWrapperComponent(queryClient), ...renderOptions }),
  };
}

/**
 * 훅을 같은 경계 안에서 렌더한다. 쿼리·뮤테이션 훅 통합테스트의 공통 진입점이다.
 *
 * `initialProps` 를 넘기면 `rerender(props)` 로 입력을 바꿔 가며 동작을 볼 수 있다 —
 * 이 자리를 비워두면 props 를 쓰는 테스트가 값을 클로저로 우회하게 되고,
 * 그러면 "무엇이 바뀌어서 다시 조회되는가" 가 코드에서 사라진다.
 *
 * ```ts
 * const { result } = renderHookWithProviders(() => useInfiniteQuery(crewQueries.members({ crewId: 1 })));
 *
 * const { rerender } = renderHookWithProviders(
 *   ({ crewId }: { crewId: number }) => useQuery(crewQueries.detail({ crewId })),
 *   { initialProps: { crewId: 42 } },
 * );
 * rerender({ crewId: 7 });
 * ```
 */
export function renderHookWithProviders<TResult, TProps = void>(
  hook: (props: TProps) => TResult,
  { queryClient = createTestQueryClient(), initialProps }: ProvidersOptions & { initialProps?: TProps } = {},
) {
  return {
    queryClient,
    ...renderHook(hook, { wrapper: createWrapperComponent(queryClient), initialProps }),
  };
}
