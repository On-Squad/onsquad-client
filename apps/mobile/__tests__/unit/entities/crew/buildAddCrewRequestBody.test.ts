import { describe, expect, it } from 'vitest';

import { buildAddCrewRequestBody } from '../../../../src/entities/crew/api/addCrewPostFetch';

/**
 * 크루 개설 제출 본문 생성 — 스펙 §5.1 1~3.
 *
 * 서버 `CrewCreateRequest` 는 `name`·`introduce`·`detail`·`kakaoLink`·`hashtags` 다섯 필드만
 * 받는다. 폼 값을 그대로 보내면 `file` 이 섞여 JSON 직렬화가 깨지고,
 * 해시태그를 enum 이름으로 바꾸면 서버 역직렬화(`HashtagTypeDeserializer`)와 어긋난다.
 */
describe('크루 개설 제출 본문 생성', () => {
  it('폼에 이미지가 담겨 있어도 제출 본문에는 이미지가 실리지 않는다', () => {
    const result = buildAddCrewRequestBody({
      name: '테스트크루',
      introduce: '소개',
      detail: '상세',
      kakaoLink: 'https://open.kakao.com/test',
      hashtags: ['활발한'],
      file: { uri: 'file:///photo.jpg' },
    });

    expect('file' in result).toBe(false);
  });

  it('해시태그를 한글 라벨 그대로 제출 본문에 싣는다', () => {
    const result = buildAddCrewRequestBody({
      name: '테스트크루',
      introduce: '소개',
      detail: '상세',
      kakaoLink: 'https://open.kakao.com/test',
      hashtags: ['활발한', '집순이'],
    });

    expect(result.hashtags).toEqual(['활발한', '집순이']);
  });

  it('제출 본문이 서버가 요구하는 다섯 개 필드와 정확히 같다', () => {
    const result = buildAddCrewRequestBody({
      name: '테스트크루',
      introduce: '소개',
      detail: '상세',
      kakaoLink: 'https://open.kakao.com/test',
      hashtags: ['활발한'],
    });

    expect(result).toEqual({
      name: '테스트크루',
      introduce: '소개',
      detail: '상세',
      kakaoLink: 'https://open.kakao.com/test',
      hashtags: ['활발한'],
    });
    expect(Object.keys(result).sort()).toEqual(['detail', 'hashtags', 'introduce', 'kakaoLink', 'name']);
  });
});
