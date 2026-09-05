import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSuspenseQuery } from '@tanstack/react-query';

import { crewQueries } from '../../entities/crew/api/crew.queries';
import { getCrewFormDefaultValues, useUpdateCrewMutation } from '../../features/crew/edit';
import { CrewForm, type CrewFormValues } from '../../features/crew/form';
import type { RootStackParamList } from '../../navigation/types';
import { toast } from '../../shared/ui/Toast';

export type CrewEditContentProps = NativeStackScreenProps<RootStackParamList, 'CrewEdit'>;

export function CrewEditContent({ route, navigation }: CrewEditContentProps) {
  const { crewId } = route.params;
  const { data } = useSuspenseQuery(crewQueries.detail({ crewId }));

  const crew = data.data;

  const { mutate: updateCrew, isPending } = useUpdateCrewMutation({ crewId });

  /**
   * 저장 후 **크루 상세로 스택을 다시 세운다.** 웹과 같은 도착지다.
   *
   * `goBack` 이 아닌 이유는 RN 고유의 문제다 — 이 앱은 `crewName` 을 route params 로
   * 들고 다니며 헤더 제목에 쓴다. 이름을 바꾸면 뒤에 쌓인 크루 상세·크루 홈·크루 관리가
   * 전부 **옛 이름**을 들고 있게 된다. 웹은 URL 이 id 뿐이라 없는 문제다.
   */
  const handleSubmit = (values: CrewFormValues) => {
    const { name, introduce, detail, kakaoLink, hashtags } = values;

    // 콜백을 훅의 `options` 로 넘기면 실패 토스트가 통째로 대체된다 — mutate 의 두 번째 인자로 준다.
    updateCrew(
      { name, introduce, detail, kakaoLink, hashtags },
      {
        onSuccess: () => {
          toast('크루 정보 수정에 성공했어요.');

          navigation.reset({
            index: 1,
            routes: [{ name: 'MainTabs' }, { name: 'CrewDetail', params: { crewId, crewName: name } }],
          });
        },
      },
    );
  };

  return (
    <CrewForm
      mode="edit"
      defaultValues={getCrewFormDefaultValues(crew)}
      imageUrl={crew.imageUrl}
      isSubmitting={isPending}
      onSubmit={handleSubmit}
    />
  );
}
