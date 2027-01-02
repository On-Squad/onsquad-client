import type { SquadCommentItem } from '@/entities/squad/types/squad.types';

import { apiFetch } from '@/shared/api/common';
import type { ResponseModel } from '@/shared/api/model';

export interface SquadReplyListGetFetchParams {
  /**
   * 스쿼드 pk
   */
  squadId: number;
  /**
   * 부모 댓글 pk
   */
  parentId: number;
  /**
   * 페이지 번호 (1부터 시작)
   */
  page?: number;
  /**
   * 한 페이지당 개수
   */
  size?: number;
}

export interface SquadReplyListGetFetchResponseProps extends ResponseModel {
  data: {
    /** 한 페이지당 개수 */
    size: number;
    /** 현재 페이지 */
    page: number;
    /** 전체 페이지 수 */
    totalPages: number;
    /** 전체 개수 */
    totalCount: number;
    /** 현재 결과 개수 */
    resultsSize: number;
    /** 대댓글 목록 */
    results: SquadCommentItem[];
  };
}

/**
 * 스쿼드 대댓글 목록 조회
 * - GET /api/squads/{squadId}/comments/{parentId}/replies
 */
export const squadReplyListGetFetch = ({ squadId, parentId, page, size }: SquadReplyListGetFetchParams) => {
  const params = new URLSearchParams();
  if (page !== undefined) params.append('page', String(page));
  if (size !== undefined) params.append('size', String(size));
  const query = params.toString();
  return apiFetch.get<SquadReplyListGetFetchResponseProps>(
    `/squads/${squadId}/comments/${parentId}/replies${query ? `?${query}` : ''}`,
  );
};
