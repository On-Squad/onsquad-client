import { publicApiFetch } from '@/shared/api/common';
import { ResponseModel } from '@/shared/api/model';

export interface AuthCodeCheckGetFetchParams {
  email: string;
  authCode: string;
}

export interface AuthCodeCheckResponseProps extends ResponseModel {
  data: {
    valid: boolean;
  };
}

/**
 * 인증코드 확인
 */
export const authCodeCheckGetFetch = ({ email, authCode }: AuthCodeCheckGetFetchParams) =>
  publicApiFetch.post<AuthCodeCheckResponseProps>('/auth/verify', { email, code: authCode });
