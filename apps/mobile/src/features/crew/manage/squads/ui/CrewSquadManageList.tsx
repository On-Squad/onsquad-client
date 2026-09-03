import type { ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Zap } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { SquadManageListItem } from '../../../../../entities/squad';
import { resolveSquadManageListView } from '../lib/resolveSquadManageListView';
import { Avatar } from '../../../../../shared/ui/Avatar';
import { Button } from '../../../../../shared/ui/Button';
import { Text } from '../../../../../shared/ui/Text';

interface CrewSquadManageListProps {
  squads: SquadManageListItem[];
  totalCount: number;
  totalPages: number;
  loadedPages: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
}

// lucide 는 색을 prop 으로 받는다 — className 대상이 아니다(토큰 예외). 웹 `fill-primary500 text-primary500` 과 같다.
const LEADER_ICON_COLOR = '#FF7800';

// 웹 `h-[18px] w-[18px]`.
const LEADER_ICON_SIZE = 18;

// 웹 카드 상단 악센트 `h-[2px]`.
const ACCENT_HEIGHT = 2;

/** 웹 악센트의 그라데이션 시작색. `linear-gradient(to right, #BF5000, transparent)` 의 #BF5000 = primary700. */
const ACCENT_COLOR = '#BF5000';

/**
 * 카드의 두 버튼을 흐리는 정도. 스쿼드 상세·참여자 목록 화면이 아직 없어
 * **못 누른다**는 것이 보여야 한다. 관리 허브의 비활성 줄(`CrewManageContent`)과 같은 값이다.
 */
const DISABLED_OPACITY = 0.4;

/**
 * 웹 `entities/squad/ui/SquadCard` 안의 `SquadCardLabel` 을 그대로 옮긴 로컬 컴포넌트.
 *
 * **공용 `Badge` 를 재사용하지 않는다.** `Badge` 는 회색 칩이라 이 라벨(primary700 배경 · 흰 글자)과
 * 색이 다르다 — 재사용하면 웹과 다른 화면이 된다.
 * 웹의 `text-[0.625rem]` 은 Text 팩토리에 대응 크기가 없어 임의값 그대로 덮어쓴다
 * (`Text.xxs` 는 0.65rem 이다).
 */
const SquadCardLabel = ({ children }: { children: ReactNode }) => (
  <View className="shrink-0 rounded bg-primary700 px-s-10">
    <Text.xxs className="text-[0.625rem] font-medium leading-150 text-white">{children}</Text.xxs>
  </View>
);

/**
 * 웹 `entities/squad/ui/SquadCard` 의 RN 미러.
 *
 * **이 화면 하나만 쓰므로 이 파일 안에 둔다** — 웹처럼 `entities/squad/ui` 로 올리는 것은
 * 두 번째 소비자(스쿼드 목록·상세)가 이관될 때다.
 */
const SquadCard = ({ item, children }: { item: SquadManageListItem; children: ReactNode }) => (
  <View className="relative overflow-hidden rounded-lg bg-white">
    {/*
      웹의 상단 악센트(`linear-gradient(to right, #BF5000, transparent)`).
      RN 에는 CSS 그라데이션이 없어 **이미 쓰고 있는** `react-native-svg` 로 같은 그라데이션을 긋는다
      (Avatar 가 같은 패키지를 쓴다). 단색 선으로 대체하면 오른쪽으로 사라지는 결이 없어져
      웹과 다른 카드가 된다.
    */}
    <View className="absolute inset-x-0 top-0 z-10 h-[2px]">
      <Svg width="100%" height={ACCENT_HEIGHT}>
        <Defs>
          <LinearGradient id="squadCardAccent" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={ACCENT_COLOR} stopOpacity={1} />
            <Stop offset="1" stopColor={ACCENT_COLOR} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={ACCENT_HEIGHT} fill="url(#squadCardAccent)" />
      </Svg>
    </View>

    <View className="flex-col gap-s-10 p-s-20">
      <View className="flex-row items-center gap-s-10">
        {item.states.isLeader && (
          <Zap size={LEADER_ICON_SIZE} color={LEADER_ICON_COLOR} fill={LEADER_ICON_COLOR} />
        )}
        <Avatar className="h-4 w-4" />
        <Text.sm className="text-grayscale800">{item.leader.nickname} 님의 스쿼드</Text.sm>
      </View>

      <Text.sm className="font-medium text-grayscale900">{item.title}</Text.sm>

      <View className="flex-row flex-wrap items-center gap-s-10">
        {item.categories.map((category) => (
          <SquadCardLabel key={category}>{category}</SquadCardLabel>
        ))}
        <SquadCardLabel>
          {item.capacity - item.remain}/{item.capacity} 명
        </SquadCardLabel>
      </View>
    </View>

    <View className="flex-row gap-s-10 p-s-10">{children}</View>
  </View>
);

/**
 * 스쿼드 관리 목록. 웹 `features/crew/manage/squads/ui/CrewSquadManageList` 의 RN 미러.
 *
 * **쿼리를 여기서 돌리지 않는다.** 웹은 페이지가 얇아 이 컴포넌트가 직접 `useInfiniteQuery` 를 쓰지만
 * RN 화면은 `Screen`(에러·로딩 경계) + `Content`(쿼리) 로 갈려 있어 쿼리는 `Content` 가 갖는다.
 *
 * 카드의 두 버튼은 웹과 같은 자리·문구·색·테두리로 그리되 `disabled` 로 **못 누르게** 둔다.
 * 스쿼드 상세·참여자 목록 화면이 아직 없다 — onPress 만 비우면 눌리는데 무반응이라 고장으로 보인다.
 * 공용 `Button` 을 쓰지 않는 이유는 그쪽이 비활성일 때 `bg-grayscale300` 을 덮어써
 * 웹의 색·테두리가 지워지기 때문이다. 웹도 이 자리는 공용 Button 이 아니라 맨 `<button>` 이다.
 */
export function CrewSquadManageList({
  squads,
  totalCount,
  totalPages,
  loadedPages,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
}: CrewSquadManageListProps) {
  const insets = useSafeAreaInsets();
  const view = resolveSquadManageListView({ squads, totalCount });

  // 웹과 같은 early return 이다 — 빈 상태에서는 카운트 행도 그리지 않는다.
  if (view.kind === 'empty') {
    return (
      // 웹은 여기에 flex-1 을 주지 않는다 — 문구가 화면 중앙이 아니라 콘텐츠 상단에 앉는다.
      // 크루원 목록(웹 CrewMemberList)은 flex-1 을 주지만 그건 그쪽 패턴이고, 스쿼드는 다르다.
      <View className="flex-1 bg-grayscale100 pt-5">
        <View className="items-center py-20">
          <Text.base className="text-grayscale600">아직 스쿼드가 없어요.</Text.base>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-grayscale100"
      contentContainerStyle={{ paddingBottom: insets.bottom }}
      contentContainerClassName="gap-4 p-5"
      data={view.squads}
      keyExtractor={(item) => String(item.id)}
      /*
        카운트 행은 **본문 상단**에 웹과 같은 자리로 둔다.
        네비게이터 헤더 제목('스쿼드 관리')에 흡수시키지 않는다 —
        웹은 `CrewManageWrapper` 를 쓰지 않아 이 행이 페이지 제목 역할을 한다.
      */
      ListHeaderComponent={
        <View className="flex-row items-center gap-2">
          <Text.lg className="font-bold text-grayscale900">스쿼드</Text.lg>
          <Text.base className="text-grayscale900">{view.totalCount}개</Text.base>
        </View>
      }
      renderItem={({ item }) => (
        <SquadCard item={item}>
          <Pressable
            disabled
            style={{ opacity: DISABLED_OPACITY }}
            className="flex-1 items-center justify-center rounded border border-primary700 p-s-20"
          >
            <Text.xs className="font-medium text-primary700">참여자 목록</Text.xs>
          </Pressable>
          <Pressable
            disabled
            style={{ opacity: DISABLED_OPACITY }}
            className="flex-1 items-center justify-center rounded bg-primary500 p-s-20"
          >
            <Text.xs className="font-medium text-white">스쿼드 바로가기</Text.xs>
          </Pressable>
        </SquadCard>
      )}
      /*
        웹과 같이 `hasNextPage` 일 때만 그린다 — 마지막 페이지에서 비활성이 아니라 사라진다.
        중복 탭은 공용 `Button` 의 `isLoading` 이 이미 막는다(내부에서 disabled 로 내려간다).
      */
      ListFooterComponent={
        hasNextPage ? (
          <Button
            variant="ghost"
            isLoading={isFetchingNextPage}
            onPress={onLoadMore}
            className="mx-auto h-auto rounded-full bg-primary50 px-4 py-2"
          >
            <Text.sm className="font-medium text-primary700">
              더보기 {loadedPages}/{totalPages}
            </Text.sm>
          </Button>
        ) : null
      }
    />
  );
}
