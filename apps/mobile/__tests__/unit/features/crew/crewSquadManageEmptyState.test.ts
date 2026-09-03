import { describe, expect, it } from 'vitest';

import { resolveSquadManageListView } from '../../../../src/features/crew/manage/squads/lib/resolveSquadManageListView';
import type { SquadManageListItem } from '../../../../src/entities/squad';

const squad = (id: number): SquadManageListItem => ({
  states: { isLeader: false, canDestroy: false },
  id,
  title: `스쿼드 ${id}`,
  capacity: 10,
  remain: 3,
  categories: ['풋살'],
  leader: { id: 100 + id, nickname: `리더${id}`, introduce: '', mbti: '' },
});

/**
 * 스쿼드 관리 목록이 **빈 화면인가 목록 화면인가**를 가른다.
 *
 * 웹 `features/crew/manage/squads/ui/CrewSquadManageList` 는 `squads.length === 0` 이면
 * "아직 스쿼드가 없어요." 만 내고 **그 위 카운트 행까지 통째로 건너뛴다**(early return).
 * 카운트 행은 웹에서 페이지 제목 역할을 하므로 — `CrewManageWrapper` 를 쓰지 않는다 —
 * 빈 크루에서 '스쿼드 0개' 가 남으면 웹에 없는 줄이 생긴다.
 *
 * 판정을 순수 함수로 빼 그 규칙을 고정한다. 화면 컴포넌트는 RN 이라 vitest 에서 못 그린다.
 */
describe('스쿼드 관리 목록 화면 판정', () => {
  it('스쿼드가 하나도 없으면 빈 화면이다 — 카운트 행이 들어설 자리가 없다', () => {
    const view = resolveSquadManageListView({ squads: [], totalCount: 0 });

    expect(view.kind).toBe('empty');
    // 빈 화면 변형에는 카운트 자체가 없다. 컴포넌트가 그리고 싶어도 그릴 값이 없다.
    expect('totalCount' in view).toBe(false);
  });

  it('서버가 totalCount 를 0 이 아닌 값으로 줘도, 실을 스쿼드가 없으면 빈 화면이다', () => {
    // 다른 크루의 카운트가 캐시에 남아 있거나 봉투의 totalCount 가 어긋난 경우.
    // 가드가 totalCount 를 보기 시작하면 여기서 '스쿼드 4개' 만 뜬 빈 목록이 나온다.
    const view = resolveSquadManageListView({ squads: [], totalCount: 4 });

    expect(view.kind).toBe('empty');
  });

  it('마지막에 빈 페이지가 하나 더 붙어도, 이미 받아둔 스쿼드가 있으면 목록 화면이다', () => {
    // 개수가 size 의 배수면 빈 페이지를 한 번 더 받는다(웹과 같은 동작).
    // 판정이 '마지막 페이지' 를 보면 그 순간 목록이 빈 화면으로 뒤집힌다.
    const view = resolveSquadManageListView({ squads: [squad(1), squad(2)], totalCount: 2 });

    expect(view.kind).toBe('list');
    expect(view.kind === 'list' && view.totalCount).toBe(2);
    expect(view.kind === 'list' && view.squads.map((item) => item.id)).toEqual([1, 2]);
  });
});
