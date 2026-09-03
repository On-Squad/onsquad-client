import { ScreenLoading } from '../../shared/ui/ScreenState';
import { ErrorHandlingWrapper } from '../../widgets/ErrorBoundary';
import { ErrorFallback } from '../../widgets/ErrorFallback';

import { CrewSquadManageContent, type CrewSquadManageContentProps } from './CrewSquadManageContent';

/** 스쿼드 관리 목록의 에러·로딩 경계. */
export function CrewSquadManageScreen(props: CrewSquadManageContentProps) {
  return (
    <ErrorHandlingWrapper fallbackComponent={ErrorFallback} suspenseFallback={<ScreenLoading />}>
      <CrewSquadManageContent {...props} />
    </ErrorHandlingWrapper>
  );
}
