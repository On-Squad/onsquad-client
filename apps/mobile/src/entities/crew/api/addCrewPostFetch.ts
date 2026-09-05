import { apiFetch } from '../../../shared/api/common';
import type { ResponseModel } from '../../../shared/api/model';

/** 크루 개설 폼이 들고 있는 값. `file` 은 폼 스키마에 남아 있지만 서버로 보내지 않는다. */
export interface AddCrewFormValues {
  name: string;
  introduce: string;
  detail: string;
  kakaoLink: string;
  hashtags: string[];
  file?: unknown;
}

/** 서버 `CrewCreateRequest` 와 같은 모양이어야 한다. 키가 하나만 달라도 `@NotEmpty` 에서 막힌다. */
export interface AddCrewRequestBody {
  name: string;
  introduce: string;
  detail: string;
  kakaoLink: string;
  hashtags: string[];
}

/** 개설 응답에는 **crewId 가 없다** — `RestResponse.created()` 가 `data` 를 빈 문자열로 준다. */
export interface AddCrewResponseProps extends ResponseModel {
  data: '';
}

/**
 * 서버로 보낼 본문을 만든다.
 *
 * **`file` 을 떼어낸다.** 폼 값을 그대로 직렬화하면 파일 객체가 JSON 에 섞여 들어간다.
 *
 * **해시태그는 한글 그대로 보낸다.** 서버 타입이 `List<HashtagType>` 이라 enum 이름(`ACTIVE`)을
 * 보내야 할 것 같지만 아니다 — `HashtagTypeDeserializer` 가 한글 텍스트로 역직렬화한다.
 * 여기서 매핑하지 마라. 웹도 폼 값을 그대로 보낸다.
 */
export function buildAddCrewRequestBody(values: AddCrewFormValues): AddCrewRequestBody {
  const { name, introduce, detail, kakaoLink, hashtags } = values;

  return { name, introduce, detail, kakaoLink, hashtags };
}

/**
 * RN `FormData` 에 JSON 파트를 붙인다.
 *
 * **RN 의 타입 선언이 실제 런타임 계약보다 좁다.** 타입은 `{ name?, type?, uri }` 만 허용하지만
 * 런타임은 `{ string, type }` 도 받는다 —
 * `Libraries/Network/FormData.js` 의 `getParts` 가 `value.type` 을 content-type 헤더로 옮기고,
 * `ReactAndroid/.../NetworkingModule.kt:957` 이 `string` 키를 본문으로 읽는다.
 *
 * 그냥 문자열을 append 하면 content-type 이 안 붙어 Spring 이 변환기를 못 찾는다 —
 * 서버가 `C006` 으로 죽는다(실측). **객체 형태가 필수다.**
 *
 * 그 간극을 이 함수 하나에 가둔다. **여기는 자동 테스트로 물 수 없다** —
 * 테스트 환경의 `FormData` 는 RN 것이 아니라 표준이라 `{ string, type }` 을
 * `"[object Object]"` 로 문자열화한다. 에뮬레이터 실측이 이 세 줄을 문다.
 */
function appendJsonPart(formData: FormData, name: string, value: unknown): void {
  const part = { string: JSON.stringify(value), type: 'application/json' };

  (formData as unknown as { append(key: string, value: typeof part): void }).append(name, part);
}

/**
 * 크루 개설.
 * - POST /api/crews
 *
 * **JSON 본문으로는 안 된다.** `consumes` 에 `application/json` 이 있지만
 * `@RequestPart` 는 multipart 를 요구한다 — JSON 으로 보내면 `C006` 이 온다(실측 2026-09-05).
 * `request` 파트 하나짜리 multipart 로 보낸다.
 *
 * 이미지는 이번 범위 밖이라 `file` 파트를 보내지 않는다. 서버가 `required = false` 다.
 */
export const addCrewPostFetch = (values: AddCrewFormValues) => {
  const formData = new FormData();

  appendJsonPart(formData, 'request', buildAddCrewRequestBody(values));

  return apiFetch.post<AddCrewResponseProps>('/crews', formData);
};
