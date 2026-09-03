import type { SquadUserInfo } from '../../../shared/types';

/**
 * 스쿼드 관리 목록의 권한 상태.
 *
 * **웹 `entities/squad/types/squad.types.ts` 를 통째로 옮기지 않는다.**
 * 관리 목록 화면이 실제로 읽는 타입만 둔다 — 상세·댓글·신청 타입은 그 화면이 이관될 때 함께 온다.
 */
export interface SquadManageStates {
  /** 리더 여부 */
  isLeader: boolean;
  /** 삭제(파기) 가능 여부 */
  canDestroy: boolean;
}

export interface SquadManageListItem {
  /** 상태 정보 (리더/삭제 권한) */
  states: SquadManageStates;
  /** 스쿼드 pk */
  id: number;
  /** 스쿼드 제목 */
  title: string;
  /** 모집 인원 */
  capacity: number;
  /** 남은 자리 */
  remain: number;
  /** 모집 카테고리 목록 */
  categories: string[];
  /** 스쿼드 리더 정보 */
  leader: SquadUserInfo;
}
