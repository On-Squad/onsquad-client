import { ScreenLoading } from '../../shared/ui/ScreenState';
import { ErrorHandlingWrapper } from '../../widgets/ErrorBoundary';
import { ErrorFallback } from '../../widgets/ErrorFallback';

import { CrewEditContent, type CrewEditContentProps } from './CrewEditContent';

/** 크루정보 수정의 **경계**. 화면 자체는 `CrewEditContent` 가 그린다. */
export function CrewEditScreen(props: CrewEditContentProps) {
  return (
    <ErrorHandlingWrapper fallbackComponent={ErrorFallback} suspenseFallback={<ScreenLoading />}>
      <CrewEditContent {...props} />
    </ErrorHandlingWrapper>
  );
}
