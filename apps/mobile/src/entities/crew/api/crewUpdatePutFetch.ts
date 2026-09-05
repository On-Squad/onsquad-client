import { apiFetch } from '../../../shared/api/common';
import type { ResponseModel } from '../../../shared/api/model';

export interface CrewUpdatePutFetchParams {
  /** 크루 pk */
  crewId: number;
  /** 크루명 */
  name: string;
  /** 크루 소개 */
  introduce: string;
  /** 크루 상세정보 */
  detail: string;
  /** 해시태그 한글 라벨 목록 */
  hashtags: string[];
  /** 카카오 오픈챗 링크 */
  kakaoLink: string;
}

export type CrewUpdatePutFetchResponseProps = ResponseModel;

/**
 * 크루 정보 수정 (이미지 제외)
 * - PUT /api/crews/{crewId}
 *
 * **개설(`addCrewPostFetch`)과 달리 multipart 가 아니다.** 서버 `CrewController.updateCrew` 는
 * `@RequestBody` 라 평범한 JSON 본문을 받는다. 개설만 `@RequestPart` 라서 FormData 가 필요했다.
 *
 * `crewId` 는 URL 로만 간다 — 본문에 섞이면 서버 `CrewUpdateRequest` 에 없는 필드가 된다.
 */
export const crewUpdatePutFetch = ({ crewId, ...body }: CrewUpdatePutFetchParams) =>
  apiFetch.put<CrewUpdatePutFetchResponseProps>(`/crews/${crewId}`, body);
