import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';

import { ImagePlus } from 'lucide-react-native';

import { crewCheckGetFetch } from '../../../../entities/crew/api/crewCheckGetFetch';
import { HASH_TAG } from '../../../../shared/config/hashTag';
import { Badge } from '../../../../shared/ui/Badge';
import { BottomSheet } from '../../../../shared/ui/BottomSheet';
import { Button } from '../../../../shared/ui/Button';
import { HashTagPicker } from '../../../../shared/ui/HashTagPicker';
import { Input } from '../../../../shared/ui/Input';
import { Text } from '../../../../shared/ui/Text';
import { Textarea } from '../../../../shared/ui/Textarea';
import { toast } from '../../../../shared/ui/Toast';
import { addCrewSchema } from '../../new';

export type CrewFormValues = z.infer<typeof addCrewSchema>;

/** 서버 `CrewCreateRequest`·`CrewUpdateRequest` 가 받는 다섯 필드. 폼이 실제로 채우는 값이다. */
export type CrewFormDefaultValues = Omit<CrewFormValues, 'file'>;

interface CrewFormProps {
  mode: 'add' | 'edit';
  defaultValues?: CrewFormDefaultValues;
  /** 수정 화면에서 현재 대표이미지. 읽기 전용으로 보여준다. */
  imageUrl?: string;
  isSubmitting: boolean;
  onSubmit: (values: CrewFormValues) => void;
}

const MAX_HASHTAGS = 5;

// lucide 는 색을 prop 으로 받는다 — className 대상이 아니다(토큰 예외). 웹과 같은 값이다.
const ADD_IMAGE_ICON_COLOR = '#909090';

const ADD_IMAGE_ICON_SIZE = 16;

const EMPTY_VALUES: CrewFormDefaultValues = {
  name: '',
  introduce: '',
  detail: '',
  kakaoLink: '',
  hashtags: [],
};

/**
 * 크루 개설·수정 공용 폼. 웹 `features/crew/form/ui/CrewForm` 의 미러.
 *
 * **mode 로 갈리는 곳은 네 군데뿐이다** — 웹과 같다.
 * 크루명 중복확인 버튼 · 이미지 칸 · 제출 버튼 문구 · 제출 중 문구.
 * 나머지 필드와 검증(`addCrewSchema`)은 두 화면이 정확히 같은 것을 쓴다 —
 * 서버 `CrewCreateRequest` 와 `CrewUpdateRequest` 의 필드가 같기 때문이다.
 */
export function CrewForm({ mode, defaultValues, imageUrl, isSubmitting, onSubmit }: CrewFormProps) {
  const insets = useSafeAreaInsets();
  const [isTagPickerOpen, setIsTagPickerOpen] = useState(false);
  const [nameChecked, setNameChecked] = useState(false);

  const formMethod = useForm<CrewFormValues>({
    resolver: zodResolver(addCrewSchema),
    defaultValues: { ...EMPTY_VALUES, ...defaultValues, file: undefined },
  });

  const { handleSubmit, watch, setValue, getValues } = formMethod;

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

  return (
    <FormProvider {...formMethod}>
      {/* 하단 제스처 바에 마지막 버튼이 가리지 않게 safe-area 를 더한다(실측). */}
      <ScrollView className="flex-1 bg-white" contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}>
        {/* 웹 CrewForm 과 같은 자리·같은 크기(h-[120px]).
            **대표이미지 변경은 아직 못 한다** — S3 도입 때 한 번에 붙인다.
            수정에서는 지금 이미지를 읽기 전용으로 보여준다. 빈 칸으로 두면
            이미지가 사라진 것처럼 보이기 때문이다. */}
        <View>
          <RNText className="mb-2 font-bold text-grayscale800">대표이미지</RNText>

          {imageUrl ? (
            <>
              <View className="h-[120px] w-full overflow-hidden rounded-lg border border-[#f8f8f8] bg-grayscale100">
                <Image className="h-full w-full" source={{ uri: imageUrl }} resizeMode="cover" />
              </View>
              <RNText className="mt-1 text-xs text-grayscale500">이미지 변경은 곧 지원할 예정이에요.</RNText>
            </>
          ) : (
            <View className="h-[120px] w-full items-center justify-center rounded-lg border border-[#f8f8f8] bg-grayscale100">
              <View className="flex-row items-center gap-2 opacity-40">
                <ImagePlus size={ADD_IMAGE_ICON_SIZE} color={ADD_IMAGE_ICON_COLOR} />
                <RNText className="text-grayscale500">대표이미지 등록</RNText>
              </View>
              <RNText className="mt-1 text-xs text-grayscale500">곧 지원할 예정이에요.</RNText>
            </View>
          )}
        </View>

        {/* 웹 CrewForm 은 필드마다 mt-6(1.5rem) 로 간격을 준다 */}
        <View className="mt-6">
          <Input<CrewFormValues>
            name="name"
            type="text"
            label="크루 이름"
            placeholder="크루 이름을 입력해주세요."
            button={
              /* 위치·색은 웹 `shared/ui/InputButton` 과 같다 — 입력창 안 우측에 겹쳐 놓는다.
                 absolute 를 안 주면 RN 은 flow 로 흘려 입력창 아래에 붙는다.
                 **수정에는 중복확인이 없다** — 웹 CrewForm 과 같다. 이름을 그대로 두고
                 저장하는 것이 정상 경로인데 자기 이름이 중복으로 잡히기 때문이다. */
              mode === 'add' ? (
                <Pressable
                  onPress={checkName}
                  className="absolute right-2 top-2 items-center justify-center rounded-md bg-[#f8f8f8] px-2 py-1"
                >
                  <RNText className="text-xs text-grayscale500">{nameChecked ? '확인됨' : '중복확인'}</RNText>
                </Pressable>
              ) : undefined
            }
          />
        </View>

        <View className="mt-6">
          <Textarea<CrewFormValues> name="introduce" label="크루 소개" placeholder="크루 소개글을 작성해주세요." />
        </View>

        <View className="mt-6">
          <Textarea<CrewFormValues> name="detail" label="크루 상세정보" placeholder="크루 상세정보를 작성해주세요." />
        </View>

        {/* 웹 CrewForm 과 같다 — 라벨 붙은 **비활성 Input** 안에 '선택하기' 버튼을 겹쳐 놓는다.
            직접 입력하는 칸이 아니라 시트를 여는 자리다. */}
        <View className="mt-6">
          <Input<CrewFormValues>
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
          <Input<CrewFormValues> name="kakaoLink" type="text" label="오픈카톡" placeholder="크루 소통방 링크를 입력해주세요." />
        </View>

        {/* isLoading 이면 Button 이 스스로 disabled 가 된다 — 연타로 요청이 두 번 나가지 않는다. */}
        <Button className="mt-6" isLoading={isSubmitting} onPress={handleSubmit(onSubmit)}>
          <Text.base className="font-semibold text-white">{mode === 'add' ? '크루 개설하기' : '저장하기'}</Text.base>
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
