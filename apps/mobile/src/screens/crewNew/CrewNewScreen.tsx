import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';

import { crewCheckGetFetch } from '../../entities/crew/api/crewCheckGetFetch';
import { crewListGetFetch } from '../../entities/crew/api/crewListGetFetch';
import { addCrewSchema, findCreatedCrewId, useAddCrewMutation } from '../../features/crew/new';
import { HASH_TAG } from '../../shared/config/hashTag';

import { ImagePlus } from 'lucide-react-native';

import { Badge } from '../../shared/ui/Badge';
import { BottomSheet } from '../../shared/ui/BottomSheet';
import { HashTagPicker } from '../../shared/ui/HashTagPicker';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { Text } from '../../shared/ui/Text';
import { Textarea } from '../../shared/ui/Textarea';
import { toast } from '../../shared/ui/Toast';
import type { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CrewNew'>;

const MAX_HASHTAGS = 5;

// lucide 는 색을 prop 으로 받는다 — className 대상이 아니다(토큰 예외). 웹과 같은 값이다.
const ADD_IMAGE_ICON_COLOR = '#909090';

const ADD_IMAGE_ICON_SIZE = 16;

type AddCrewFormValues = z.infer<typeof addCrewSchema>;

export function CrewNewScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [nameChecked, setNameChecked] = useState(false);

  const formMethod = useForm<AddCrewFormValues>({
    resolver: zodResolver(addCrewSchema),
    defaultValues: { name: '', introduce: '', detail: '', kakaoLink: '', hashtags: [], file: undefined },
  });

  const { handleSubmit, watch, setValue, getValues } = formMethod;

  const { mutate: addCrew, isPending } = useAddCrewMutation();

  const hashtags = watch('hashtags') ?? [];
  const watchedName = watch('name');

  useEffect(() => {
    setNameChecked(false);
  }, [watchedName]);

  // 웹은 useApiMutation 을 쓰지만 여기서는 셸이 세션을 쥐는 구조라 fetch 를 직접 부른다.
  const checkName = async () => {
    const name = getValues('name');

    if (!name) return;

    try {
      const res = await crewCheckGetFetch({ crewName: name });
      // 봉투의 success 가 아니라 body 의 duplicate 가 답이다 — 웹 CrewForm 과 같다.
      const { duplicate } = res.data.data;

      setNameChecked(!duplicate);
      toast(duplicate ? `${name}은(는) 이미 사용 중이에요.` : '멋진 크루 이름이네요!');
    } catch {
      toast('확인에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const toggleTag = (tag: string) => {
    const next = hashtags.includes(tag)
      ? hashtags.filter((item) => item !== tag)
      : hashtags.length < MAX_HASHTAGS
        ? [...hashtags, tag]
        : hashtags;

    setValue('hashtags', next, { shouldValidate: true });
  };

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

  const onSubmit = handleSubmit((values) => {
    // 콜백을 훅의 `options` 로 넘기면 실패 토스트가 통째로 대체된다 — mutate 의 두 번째 인자로 준다.
    addCrew(values, {
      onSuccess: () => {
        toast('크루 생성에 성공했어요.');
        void goToCreatedCrew(values.name);
      },
    });
  });

  return (
    <FormProvider {...formMethod}>
      {/* 하단 제스처 바에 마지막 버튼이 가리지 않게 safe-area 를 더한다(실측). */}
      <ScrollView className="flex-1 bg-white" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}>
        {/* 웹 CrewForm 과 같은 자리·같은 크기(h-[120px])지만 **비활성**이다.
            대표이미지는 S3 도입 때 한 번에 붙인다 — 지금 고르게 두면 제출에 안 실려
            아무 말 없이 사라진다. 되는 것처럼 보이는 것보다 못 하는 편이 낫다. */}
        <View>
          <RNText className="mb-2 font-bold text-grayscale800">대표이미지</RNText>

          <View className="h-[120px] w-full items-center justify-center rounded-lg border border-[#f8f8f8] bg-grayscale100">
            <View className="flex-row items-center gap-2 opacity-40">
              <ImagePlus size={ADD_IMAGE_ICON_SIZE} color={ADD_IMAGE_ICON_COLOR} />
              <RNText className="text-grayscale500">대표이미지 등록</RNText>
            </View>
            <RNText className="mt-1 text-xs text-grayscale500">곧 지원할 예정이에요.</RNText>
          </View>
        </View>

        {/* 웹 CrewForm 은 필드마다 mt-6(1.5rem) 로 간격을 준다 */}
        <View className="mt-6">
          <Input<AddCrewFormValues>
            name="name"
            type="text"
            label="크루 이름"
            placeholder="크루 이름을 입력해주세요."
            button={
            /* 위치·색은 웹 `shared/ui/InputButton` 과 같다 — 입력창 안 우측에 겹쳐 놓는다.
               absolute 를 안 주면 RN 은 flow 로 흘려 입력창 아래에 붙는다. */
            <Pressable
              onPress={checkName}
              className="absolute right-2 top-2 items-center justify-center rounded-md bg-[#f8f8f8] px-2 py-1"
            >
                <RNText className="text-xs text-grayscale500">{nameChecked ? '확인됨' : '중복확인'}</RNText>
              </Pressable>
            }
          />
        </View>

        <View className="mt-6">
          <Textarea<AddCrewFormValues> name="introduce" label="크루 소개" placeholder="크루 소개글을 작성해주세요." />
        </View>

        <View className="mt-6">
          <Textarea<AddCrewFormValues> name="detail" label="크루 상세정보" placeholder="크루 상세정보를 작성해주세요." />
        </View>

        {/* 웹 CrewForm 과 같다 — 라벨 붙은 **비활성 Input** 안에 '선택하기' 버튼을 겹쳐 놓는다.
            직접 입력하는 칸이 아니라 시트를 여는 자리다. */}
        <View className="mt-6">
          <Input<AddCrewFormValues>
            name="hashtags"
            type="text"
            label="해시태그"
            placeholder="크루를 나타내는 태그를 작성해 보세요."
            maxLength={15}
            disabled
            button={
              <Pressable
                onPress={() => setIsTagPickerOpen(true)}
                className="absolute right-2 top-2 items-center justify-center rounded-md bg-[#f8f8f8] px-2 py-1"
              >
                <RNText className="text-xs text-grayscale500">선택하기</RNText>
              </Pressable>
            }
          />

          <View className="mt-3 flex-row flex-wrap items-center gap-1">
            {hashtags.map((tag) => (
              <Badge
                key={tag}
                className="rounded-xl border-secondary bg-white"
                labelClassName="text-secondary"
                onRemove={() => toggleTag(tag)}
              >
                {tag}
              </Badge>
            ))}
          </View>

        </View>

        <View className="mt-6">
          <Input<AddCrewFormValues> name="kakaoLink" type="text" label="오픈카톡" placeholder="크루 소통방 링크를 입력해주세요." />
        </View>

        {/* isLoading 이면 Button 이 스스로 disabled 가 된다 — 연타로 크루가 두 개 만들어지지 않는다. */}
        <Button className="mt-6" isLoading={isPending} onPress={onSubmit}>
          <Text.base className="font-semibold text-white">크루 개설하기</Text.base>
        </Button>

        {/* 웹 CrewForm 과 같은 구조 — BottomSheet('크루 해시태그') 안에 태그 그리드와 입력완료/취소 */}
        <BottomSheet title="크루 해시태그" isOpen={isTagPickerOpen} onClose={() => setIsTagPickerOpen(false)}>
          <HashTagPicker
            selected={hashtags}
            tags={HASH_TAG}
            maxCount={MAX_HASHTAGS}
            onSubmit={(tags) => {
              setValue('hashtags', tags, { shouldValidate: true });
              setIsTagPickerOpen(false);
            }}
            onCancel={() => setIsTagPickerOpen(false)}
            onExceed={() => toast(`최대 ${MAX_HASHTAGS}개까지 등록가능해요.`)}
          />
        </BottomSheet>
      </ScrollView>
    </FormProvider>
  );
}
