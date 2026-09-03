import { apiFetch } from '../../../shared/api/common';
import type { ResponseModel } from '../../../shared/api/model';
import type { SquadManageListItem } from '../types/squad.types';

export interface CrewSquadManageListGetFetchParams {
  /** 크루 pk */
  crewId: number;
  /** 페이지 번호 (0부터 시작) */
  page?: number;
  /** 한 페이지당 개수 */
  size?: number;
}

export interface CrewSquadManageListResponseProps extends ResponseModel {
  data: {
    size: number;
    page: number;
    totalPages: number;
    totalCount: number;
    resultsSize: number;
    results: SquadManageListItem[];
  };
}

/**
 * 크루 스쿼드 관리 목록 조회
 * - GET /api/crews/{crewId}/squads/manage
 *
 * **page 는 1부터다.** 서버가 one-indexed 다 — 백엔드 `JpaConfig` 가
 * `setOneIndexedParameters(true)` 로 페이지 리졸버를 설정해서 page=0 과 page=1 이
 * 같은 첫 페이지를 반환한다(실측). 0 으로 시작하면 더보기가 1페이지를 다시 받아
 * 같은 스쿼드가 목록에 두 번 들어가고 버튼이 사라지지 않는다.
 * 크루원 목록(`crewMembersGetFetch`)이 1-based 인 것과 같은 이유다.
 */
export const crewSquadManageListGetFetch = ({ crewId, size = 5, page = 1 }: CrewSquadManageListGetFetchParams) =>
  apiFetch.get<CrewSquadManageListResponseProps>(`/crews/${crewId}/squads/manage?size=${size}&page=${page}`);
