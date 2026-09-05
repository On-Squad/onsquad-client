/**
 * 크루 목록 조회 결과에서 **방금 만든 크루**의 id 를 찾는다.
 *
 * **왜 이런 게 필요한가.** 크루 개설 응답에 crewId 가 없다 —
 * 서버가 `RestResponse.created()` 로 `data` 를 빈 문자열로 준다.
 * 만든 크루로 이동하려면 이름으로 되찾는 수밖에 없다.
 *
 * **왜 이름으로 찾는 것이 확실한가.** 크루 이름은 DB 유니크 제약(`uk_crew_name`)이고
 * 개설 시 서버도 `validateCrewNameIsDuplicate` 로 막는다. 같은 이름이 둘일 수 없다.
 *
 * **왜 `results[0]` 이 아닌가.** 서버 검색이 `startsWithIgnoreCase` 인 **prefix 매칭**이다.
 * `테스트` 로 검색하면 `테스트클럽` 도 딸려 온다. 순서(`createdAt DESC`)에 기대면
 * 같은 순간에 만들어진 다른 크루가 있을 때 엉뚱한 크루로 들어간다.
 */
export function findCreatedCrewId({
  results,
  crewName,
}: {
  results: { id: number; name: string }[];
  crewName: string;
}): number | undefined {
  return results.find((crew) => crew.name === crewName)?.id;
}
