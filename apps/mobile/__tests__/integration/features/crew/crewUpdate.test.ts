import { useQuery } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';

import { crewQueries } from '../../../../src/entities/crew/api/crew.queries';
import { useUpdateCrewMutation } from '../../../../src/features/crew/edit/model/useUpdateCrewMutation';
import { server } from '../../../setup/msw/server';
import { renderHookWithProviders } from '../../utils/renderHookWithProviders';

const BASE = 'http://localhost:8080/api';

const updateParams = {
  name: '수정된 크루명',
  introduce: '수정된 한 줄 소개',
  detail: '수정된 상세 설명',
  hashtags: ['활발한'],
  kakaoLink: 'https://open.kakao.com/o/updated',
};

describe('크루 정보 수정', () => {
  it('크루 정보를 저장하면 그 크루로 수정 요청이 나간다', async () => {
    const receivedRequests: { crewId: string; body: Record<string, unknown> }[] = [];

    server.use(
      http.put(`${BASE}/crews/:crewId`, async ({ params, request }) => {
        receivedRequests.push({
          crewId: String(params.crewId),
          body: (await request.json()) as Record<string, unknown>,
        });

        return HttpResponse.json({ status: 200, success: true });
      }),
    );

    const { result } = renderHookWithProviders(() => useUpdateCrewMutation({ crewId: 99 }));

    await act(() => result.current.mutate(updateParams));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(receivedRequests).toHaveLength(1);
    expect(receivedRequests[0].crewId).toBe('99');
    expect('crewId' in receivedRequests[0].body).toBe(false);
    expect(Object.keys(receivedRequests[0].body).sort()).toEqual([
      'detail',
      'hashtags',
      'introduce',
      'kakaoLink',
      'name',
    ]);
  });

  it('저장에 성공하면 크루 정보가 다시 조회된다', async () => {
    let detailRequestCount = 0;

    server.use(
      http.get(`${BASE}/crews/99`, () => {
        detailRequestCount += 1;

        return HttpResponse.json({ status: 200, success: true, data: { id: 99 } });
      }),
      http.put(`${BASE}/crews/99`, () => HttpResponse.json({ status: 200, success: true })),
    );

    const { result } = renderHookWithProviders(() => ({
        detail: useQuery(crewQueries.detail({ crewId: 99 })),
        update: useUpdateCrewMutation({ crewId: 99 }),
      }));

    await waitFor(() => expect(detailRequestCount).toBe(1));

    await act(() => result.current.update.mutate(updateParams));
    await waitFor(() => expect(detailRequestCount).toBe(2));
  });

  it('이미 있는 이름으로 저장하면 실패가 화면 경계까지 전달된다', async () => {
    server.use(
      http.put(`${BASE}/crews/:crewId`, () =>
        HttpResponse.json({
          status: 400,
          success: false,
          error: { code: 'CRW001', message: '크루가 이미 존재하여 크루를 개설할 수 없습니다.' },
        }),
      ),
    );

    const { result } = renderHookWithProviders(() => useUpdateCrewMutation({ crewId: 99 }));

    await act(() => result.current.mutate(updateParams));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error instanceof TypeError).toBe(false);
    expect(result.current.error?.message).toBe('크루가 이미 존재하여 크루를 개설할 수 없습니다.');
  });
});
