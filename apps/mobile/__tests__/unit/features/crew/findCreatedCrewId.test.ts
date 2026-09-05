import { describe, expect, it } from 'vitest';

import { findCreatedCrewId } from '../../../../src/features/crew/new/lib/findCreatedCrewId';

/**
 * 크루 개설 응답에는 crewId 가 없다(스펙 §1.1-C). 방금 만든 크루 이름으로 목록을 재조회해
 * 되찾는데, 그 검색이 prefix 매칭(`startsWithIgnoreCase`, 스펙 §1.4)이라 이름이 겹치는
 * 다른 크루가 먼저 올 수 있다. 이 함수가 그중 정확히 같은 이름을 골라내는지 검증한다.
 */
describe('개설한 크루 id 찾기', () => {
  it('검색 결과에 이름이 겹치는 다른 크루가 섞여 있어도 정확히 같은 이름의 크루를 고른다', () => {
    const result = findCreatedCrewId({
      results: [
        { id: 1, name: '테스트클럽' },
        { id: 2, name: '테스트' },
      ],
      crewName: '테스트',
    });

    expect(result).toBe(2);
  });

  it('검색 결과에 방금 만든 이름이 없으면 찾지 못했다는 뜻으로 undefined 를 반환한다', () => {
    const result = findCreatedCrewId({
      results: [{ id: 1, name: '테스트클럽' }],
      crewName: '테스트',
    });

    expect(result).toBeUndefined();
  });

  it('검색 결과가 비어 있으면 undefined 를 반환한다', () => {
    const result = findCreatedCrewId({
      results: [],
      crewName: '테스트',
    });

    expect(result).toBeUndefined();
  });
});
