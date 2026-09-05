import { type AddCrewFormValues, addCrewPostFetch } from '../../../../entities/crew/api/addCrewPostFetch';
import { crewQueries } from '../../../../entities/crew/api/crew.queries';
import { useApiMutation } from '../../../../shared/lib/queries/useApiMutation';

/**
 * 크루 개설
 * - 성공 시 크루 목록 갱신 — 만든 크루가 홈·크루 탐색에 바로 보여야 한다
 *
 * **성공 콜백은 여기 `options` 로 넘기지 마라.** `useApiMutation` 이 `...options` 를
 * 자기 콜백 뒤에 펼쳐서, `onSuccess`/`onError` 를 주면 훅의 것이 **통째로 대체**된다 —
 * 실패 토스트가 사라진다. 콜백은 호출부에서 `mutate` 의 두 번째 인자로 준다.
 */
export const useAddCrewMutation = () =>
  useApiMutation({
    fetcher: (values: AddCrewFormValues) => addCrewPostFetch(values),
    invalidateKey: crewQueries.lists(),
  });
