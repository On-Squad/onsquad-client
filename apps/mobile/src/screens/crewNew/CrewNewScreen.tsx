import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { crewListGetFetch } from '../../entities/crew/api/crewListGetFetch';
import { findCreatedCrewId, useAddCrewMutation } from '../../features/crew/new';
import { CrewForm, type CrewFormValues } from '../../features/crew/form';
import type { RootStackParamList } from '../../navigation/types';
import { toast } from '../../shared/ui/Toast';

type Props = NativeStackScreenProps<RootStackParamList, 'CrewNew'>;

export function CrewNewScreen({ navigation }: Props) {
  const { mutate: addCrew, isPending } = useAddCrewMutation();

  /**
   * 개설 후 **만든 크루로 들어간다.**
   *
   * 개설 응답에 crewId 가 없어서(`RestResponse.created()` 가 `data` 를 빈 문자열로 준다)
   * 이름으로 되찾는다. 크루 이름은 DB 유니크 제약이라 정확히 하나다.
   *
   * 못 찾아도 **크루는 이미 만들어졌다.** 성공 토스트는 그대로 띄우고 홈으로 보낸다 —
   * 여기서 실패로 보이게 하면 다시 만들려다 중복 이름으로 막히는 흐름이 된다.
   */
  const goToCreatedCrew = async (crewName: string) => {
    try {
      const res = await crewListGetFetch({ crewName, size: 10, page: 1 });
      const crewId = findCreatedCrewId({ results: res.data.data.results, crewName });

      if (crewId === undefined) {
        navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });

        return;
      }

      // 뒤로가기로 개설 폼에 돌아오면 안 된다 — 스택을 홈 + 크루 상세 두 장으로 다시 세운다.
      navigation.reset({
        index: 1,
        routes: [{ name: 'MainTabs' }, { name: 'CrewDetail', params: { crewId, crewName } }],
      });
    } catch {
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    }
  };

  const handleSubmit = (values: CrewFormValues) => {
    // 콜백을 훅의 `options` 로 넘기면 실패 토스트가 통째로 대체된다 — mutate 의 두 번째 인자로 준다.
    addCrew(values, {
      onSuccess: () => {
        toast('크루 생성에 성공했어요.');
        void goToCreatedCrew(values.name);
      },
    });
  };

  return <CrewForm mode="add" isSubmitting={isPending} onSubmit={handleSubmit} />;
}
