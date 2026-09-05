import { crewQueries } from '../../../../entities/crew/api/crew.queries';
import { type CrewUpdatePutFetchParams, crewUpdatePutFetch } from '../../../../entities/crew/api/crewUpdatePutFetch';
import { useApiMutation } from '../../../../shared/lib/queries/useApiMutation';
import { translateCrewUpdateError } from '../lib/translateCrewUpdateError';

/**
 * 크루 정보 수정 (이미지 제외).
 *
 * 웹 `useUpdateCrewInfoMutation` 과 같이 `crewQueries.root()` 를 통째로 무효화한다 —
 * 이름·해시태그가 바뀌면 상세·목록·홈·관리가 한꺼번에 낡기 때문이다.
 *
 * 실패 문구는 `useApiMutation` 에 닿기 전에 갈아끼운다. `options.onError` 로 덮으면
 * 훅이 하던 토큰 만료 처리까지 통째로 대체돼서, 봉투를 넘기는 이 자리가 유일하게 안전한 지점이다.
 */
export const useUpdateCrewMutation = ({ crewId }: { crewId: number }) =>
  useApiMutation({
    fetcher: async (params: Omit<CrewUpdatePutFetchParams, 'crewId'>) => {
      const res = await crewUpdatePutFetch({ crewId, ...params });

      return { ...res, data: { ...res.data, error: translateCrewUpdateError(res.data.error) } };
    },
    invalidateKey: crewQueries.root(),
  });
