import { describe, expect, it } from 'vitest';

import { getCrewListInitialData } from '../../../../src/features/crew/list/lib/getCrewListInitialData';
import type { CrewListResponseProps } from '../../../../src/entities/crew/api/crewListGetFetch';

type CrewListData = CrewListResponseProps['data'];

/**
 * 홈 화면이 `crewQueries.list()` 로 받아두는 1페이지 응답 모양.
 * 실제 타입(`CrewListResponseProps['data']`)의 전 필드를 채운다 — 부분 객체는
 * 옵셔널 체이닝 뒤에 숨은 분기를 통과시키지 못한다.
 */
function makeCrewListData(resultsSize: number): CrewListData {
  return {
    page: 1,
    results: Array.from({ length: resultsSize }, (_, i) => ({
      id: i + 1,
      name: `크루 ${i + 1}`,
      introduce: '한 줄 소개',
      detail: '상세 설명',
      imageUrl: 'https://example.com/image.png',
      kakaoLink: 'https://open.kakao.com/o/abc',
      hashtags: ['활발한'],
      memberCount: 4,
      owner: {
        id: 1,
        nickname: '크루장',
        introduce: '크루장 소개',
        mbti: 'ISTJ',
      },
    })),
    resultsSize,
    size: 10,
    totalCount: resultsSize,
    totalPages: 1,
  };
}

describe('크루 탐색 목록 시작 데이터 시딩 — 홈에서 넘어올 때 폴백 깜빡임 방지', () => {
  it('검색어가 있으면 홈이 받아둔 목록을 시딩하지 않는다', () => {
    const result = getCrewListInitialData({ crewName: '러닝', crewList: makeCrewListData(10) });

    expect(result).toBeUndefined();
  });

  it('홈을 거치지 않아 받아둔 목록이 없으면 시딩하지 않는다', () => {
    const result = getCrewListInitialData({ crewName: '', crewList: undefined });

    expect(result).toBeUndefined();
  });

  it('검색어 없이 홈의 목록을 그대로 첫 페이지로 시딩한다', () => {
    const crewList = makeCrewListData(9);

    const result = getCrewListInitialData({ crewName: '', crewList });

    expect(result?.pageParams).toEqual([1]);
    expect(result?.pages).toHaveLength(1);
    expect(result?.pages[0].data).toBe(crewList);
  });

  it('첫 페이지가 꽉 차지 않으면 다음 페이지를 이어받지 않는다', () => {
    const result = getCrewListInitialData({ crewName: '', crewList: makeCrewListData(9) });

    expect(result?.pages[0].nextPage).toBeUndefined();
  });

  it('첫 페이지가 정확히 꽉 차면 다음 페이지를 이어받는다', () => {
    const result = getCrewListInitialData({ crewName: '', crewList: makeCrewListData(10) });

    expect(result?.pages[0].nextPage).toBe(2);
  });

  it('첫 페이지 요청 결과가 페이지 크기를 넘겨받아도 다음 페이지로 취급하지 않는다', () => {
    const result = getCrewListInitialData({ crewName: '', crewList: makeCrewListData(11) });

    expect(result?.pages[0].nextPage).toBeUndefined();
  });
});
