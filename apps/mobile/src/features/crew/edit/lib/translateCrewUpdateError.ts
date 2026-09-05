/** 크루 이름이 겹쳤을 때 사용자에게 보여줄 문구. */
export const CREW_NAME_TAKEN_MESSAGE = '이미 사용 중인 이름이에요.';

/**
 * 서버가 이름 중복을 알려주는 방식은 **유니크 제약 위반**뿐이다.
 *
 * 크루 이름은 `uk_crew_name` 이고, 겹치면 서버가 `DataIntegrityViolationException` 을 잡아
 * 공통 코드 `C008` 로 내려준다 — `"이미 처리된 요청입니다. uri : /api/crews/9003"`.
 * 이름이 겹쳤다는 정보가 어디에도 없어 **사용자에게 틀린 말**이고,
 * 수정 화면에는 중복확인 버튼도 없다(중복확인 API 에 crewId 가 없어 자기 자신을 제외할 수 없다).
 *
 * `crew` 의 유니크 제약은 이름 **하나뿐**이라 이 엔드포인트에서 C008 은 곧 이름 중복이다.
 * 그래서 이 코드만 바꾸고, 나머지는 서버가 준 문구를 그대로 둔다.
 */
export function translateCrewUpdateError(
  error: { code: string; message: string } | undefined,
): { code: string; message: string } | undefined {
  if (error?.code !== 'C008') {
    return error;
  }

  return { ...error, message: CREW_NAME_TAKEN_MESSAGE };
}
