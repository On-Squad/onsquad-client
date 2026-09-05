import { describe, expect, it } from 'vitest';

import { getCrewFormDefaultValues } from '../../../../src/features/crew/edit/lib/getCrewFormDefaultValues';

/**
 * 수정 폼은 `useForm({ defaultValues })` 로 현재 크루 값을 채운다.
 * 필드 하나를 빠뜨리면 그 칸이 빈 문자열로 열리고, 사용자가 손대지 않아도
 * 저장 시 그 값이 지워진다. 서버 `CrewUpdateRequest` 는 5개 필드를 전부 받으므로
 * 부분 수정이 아니다 — 조용한 데이터 손실이다.
 */
describe('크루 수정 폼 초기값', () => {
  it('수정 화면을 열면 지금 크루 값이 폼에 그대로 채워진다', () => {
    const result = getCrewFormDefaultValues({
      id: 1,
      name: '러닝크루',
      introduce: '한강에서 같이 뛰어요',
      detail: '매주 토요일 오전 7시 반포한강공원 집합',
      imageUrl: 'https://example.com/crew.png',
      kakaoLink: 'https://open.kakao.com/o/abc123',
      memberCount: 12,
      hashtags: ['러닝', '한강'],
    });

    expect(result).toEqual({
      name: '러닝크루',
      introduce: '한강에서 같이 뛰어요',
      detail: '매주 토요일 오전 7시 반포한강공원 집합',
      kakaoLink: 'https://open.kakao.com/o/abc123',
      hashtags: ['러닝', '한강'],
    });
  });

  it('폼이 쓰지 않는 응답 필드는 폼 값에 섞이지 않는다', () => {
    const result = getCrewFormDefaultValues({
      id: 1,
      name: '러닝크루',
      introduce: '한강에서 같이 뛰어요',
      detail: '매주 토요일 오전 7시 반포한강공원 집합',
      imageUrl: 'https://example.com/crew.png',
      kakaoLink: 'https://open.kakao.com/o/abc123',
      memberCount: 12,
      hashtags: ['러닝', '한강'],
    });

    expect(Object.keys(result).sort()).toEqual(['detail', 'hashtags', 'introduce', 'kakaoLink', 'name']);
  });

  it('해시태그가 없는 크루도 빈 목록으로 열린다', () => {
    const result = getCrewFormDefaultValues({
      id: 2,
      name: '독서모임',
      introduce: '매달 책 한 권',
      detail: '온라인으로 진행합니다',
      imageUrl: 'https://example.com/book.png',
      kakaoLink: 'https://open.kakao.com/o/def456',
      memberCount: 5,
      hashtags: [],
    });

    expect(result.hashtags).toEqual([]);
  });
});
