import { describe, expect, it } from 'vitest';

import { shouldShowMembersEmptyState } from '../../../../src/features/crew/manage/members/lib/shouldShowMembersEmptyState';

/**
 * 크루원 목록의 빈 상태("크루원이 없습니다") 표시 판정.
 *
 * 원래 화면은 `!isFetchingNextPage && members.length === 0` 으로 막고 있었다.
 * 첫 요청이 도는 동안 `isFetchingNextPage` 는 false 다 — "다음 페이지"를 받는 게 아니니까.
 * 그래서 목록이 아직 비어 있는 그 순간 빈 상태가 한 번 번쩍이고 나서야 목록이 그려졌다.
 *
 * 판정 기준을 `isPending`(첫 페이지가 아직 없는 상태)으로 옮겨 그 깜빡임을 없앤다.
 * 이 테스트는 그 기준이 되돌아가지 않도록 고정한다.
 */
describe('크루원 빈 상태 표시 판정', () => {
  it('첫 로딩 중에는 목록이 비어 있어도 빈 상태를 그리지 않는다 — 깜빡임의 원인', () => {
    expect(shouldShowMembersEmptyState({ isPending: true, memberCount: 0 })).toBe(false);
  });

  it('첫 로딩이 끝났고 크루원이 하나도 없으면 빈 상태를 그린다', () => {
    expect(shouldShowMembersEmptyState({ isPending: false, memberCount: 0 })).toBe(true);
  });

  it('크루원이 있으면 빈 상태를 그리지 않는다', () => {
    expect(shouldShowMembersEmptyState({ isPending: false, memberCount: 3 })).toBe(false);
  });

  it('첫 로딩 중이면서 이미 받아둔 크루원이 있어도 빈 상태를 그리지 않는다', () => {
    expect(shouldShowMembersEmptyState({ isPending: true, memberCount: 3 })).toBe(false);
  });
});
