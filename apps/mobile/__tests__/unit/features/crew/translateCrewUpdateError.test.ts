import { describe, expect, it } from 'vitest';

import {
  CREW_NAME_TAKEN_MESSAGE,
  translateCrewUpdateError,
} from '../../../../src/features/crew/edit/lib/translateCrewUpdateError';

/**
 * 크루 이름은 DB 유니크 제약(`uk_crew_name`)이라 이미 있는 이름으로 저장하면 서버가
 * `DataIntegrityViolationException` 을 잡아 공통 핸들러로 `C008`(이미 처리된 요청입니다)을
 * 내려준다. 이 문구는 사용자에게 틀린 말이다 — 이름이 겹쳤다는 정보가 없고, 수정 화면에는
 * 중복확인 버튼도 없어 미리 확인할 방법도 없다. `crew` 테이블의 유니크 제약은 이름 하나뿐이라
 * 이 엔드포인트에서 C008 은 곧 이름 중복이므로, 이 함수가 사람이 읽을 수 있는 문구로 바꾼다.
 */
describe('크루 정보 수정 실패 문구 번역', () => {
  it('이미 있는 이름으로 저장하면 이름이 겹쳤다는 것을 알려준다', () => {
    const result = translateCrewUpdateError({
      code: 'C008',
      message: '이미 처리된 요청입니다. uri : /api/crews/9003',
    });

    expect(result).toEqual({ code: 'C008', message: CREW_NAME_TAKEN_MESSAGE });
    expect(result?.message).not.toContain('이미 처리된');
    expect(result?.message).not.toContain('uri');
  });

  it('이름 중복이 아닌 실패는 서버가 준 문구 그대로 보여준다', () => {
    const error = { code: 'CRM001', message: '사용자가 크루에 속해있지 않습니다.' };

    const result = translateCrewUpdateError(error);

    expect(result).toEqual(error);
  });

  it('저장에 성공하면 보여줄 실패 문구가 없다', () => {
    const result = translateCrewUpdateError(undefined);

    expect(result).toBeUndefined();
  });
});
