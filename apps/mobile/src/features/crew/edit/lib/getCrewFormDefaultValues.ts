import type { CrewFormDefaultValues } from '../../form';

/**
 * 크루 상세 응답에서 **수정 폼이 채울 값만** 뽑는다.
 *
 * 서버 `CrewUpdateRequest` 는 다섯 필드를 전부 받는다 — 부분 수정이 아니다.
 * 여기서 필드 하나를 빠뜨리면 그 칸이 빈 문자열로 열리고, 사용자가 손대지 않아도
 * 저장하는 순간 그 값이 지워진다. **조용한 데이터 손실**이라 따로 떼어 테스트한다.
 */
export function getCrewFormDefaultValues(crew: {
  name: string;
  introduce: string;
  detail: string;
  kakaoLink: string;
  hashtags: string[];
  /** 아래는 상세 응답에 함께 오지만 폼이 쓰지 않는다. 받아만 두고 버린다. */
  id: number;
  imageUrl: string;
  memberCount: number;
}): CrewFormDefaultValues {
  const { name, introduce, detail, kakaoLink, hashtags } = crew;

  return { name, introduce, detail, kakaoLink, hashtags };
}
