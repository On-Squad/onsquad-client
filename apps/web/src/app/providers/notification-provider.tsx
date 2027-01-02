'use client';

import React, { createContext, useContext, useEffect, useRef } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { crewQueries } from '@/entities/crew';
import { memberQueries } from '@/entities/member';
import {
  NOTIFICATION_DETAIL,
  NOTIFICATION_SSE_EVENT,
  type NotificationMessage,
  getNotificationToastTitle,
  notificationQueries,
} from '@/entities/notification';

import { SseClient } from '@/shared/api/sse/sse-client';
import { TOAST } from '@/shared/config/toast';
import { refreshSession } from '@/shared/lib/auth/sessionRefresh';
import { useUser } from '@/shared/lib/hooks';
import { useToast } from '@/shared/lib/hooks/useToast';

export const NotificationContext = createContext<SseClient | null>(null);

export const useNotification = () => {
  return useContext(NotificationContext);
};

const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const sseRef = useRef<SseClient | null>(null);

  const user = useUser();

  const queryClient = useQueryClient();

  const { toast } = useToast();

  // 재접속은 렌더 이후에 일어나므로, 항상 최신 토큰을 읽을 수 있게 ref 에 둔다.
  const tokenRef = useRef(user?.accessToken);

  // 아래의 연결 effect 보다 먼저 실행되어야 한다.
  useEffect(() => {
    tokenRef.current = user?.accessToken;
    sseRef.current?.onTokenChange();
  }, [user?.accessToken]);

  const userId = user?.id;

  // 연결 수명은 로그인한 사용자에 맞춘다. cleanup 은 연결 상태와 관계없이 닫고 재시도도 취소한다.
  useEffect(() => {
    if (!userId) return;

    const sseClient = (sseRef.current ??= new SseClient());

    const handleNotification = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as NotificationMessage;

        const title = getNotificationToastTitle(data);

        if (title) {
          toast({ title, className: TOAST.primary });
        }

        // 합류신청 결과(수락/거절) 알림 수신 시, 소비자 화면의 가입 상태가 즉시 갱신되도록
        // 관련 쿼리를 무효화한다. (크루 상세에서 '가입신청' 상태가 남아있는 문제 해결)
        const crewId = data.payload?.crewId;
        if (
          (data.detail === NOTIFICATION_DETAIL.CREW_ACCEPT || data.detail === NOTIFICATION_DETAIL.CREW_REJECT) &&
          crewId != null
        ) {
          queryClient.invalidateQueries({ queryKey: crewQueries.detail({ crewId }).queryKey });
          queryClient.invalidateQueries({ queryKey: memberQueries.myCrewRequests().queryKey });
          queryClient.invalidateQueries({ queryKey: memberQueries.myCrewParticipants().queryKey });
        }
      } catch {
        // heartbeat/connect 등 파싱 불가하거나 매핑 없는 이벤트는 무시한다.
      }
    };

    sseClient.connect({
      getToken: () => tokenRef.current,
      buildUrl: (token) => `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/notifications/sse?accessToken=${token}`,
      refresh: refreshSession,
      // 백엔드는 모든 알림을 named event 'user' 로 전송한다(SseTopic.USER).
      listeners: { [NOTIFICATION_SSE_EVENT]: handleNotification },
      // 끊긴 사이의 알림은 SSE 로 다시 오지 않으므로 목록을 다시 조회한다.
      onReconnect: () => queryClient.invalidateQueries({ queryKey: notificationQueries.root() }),
    });

    return () => sseClient.disconnect();
  }, [userId]);

  return <NotificationContext.Provider value={sseRef.current}>{children}</NotificationContext.Provider>;
};

export default NotificationProvider;
