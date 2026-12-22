import { Navigate } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';

import { NarrowOnly } from '#components/responsive';

/** A phone-only MZ screen; wide windows go to the Plan instead. */
export function MzNarrowRoute({
  name,
}: {
  name: 'MzHomePage' | 'MzSpendingPage' | 'MzReviewPage';
}) {
  const { isNarrowWidth } = useResponsive();
  return isNarrowWidth ? (
    <NarrowOnly name={name} />
  ) : (
    <Navigate to="/budget" replace />
  );
}
