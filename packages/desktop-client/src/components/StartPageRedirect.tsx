import { Navigate } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';

import { useFeatureFlag } from '#hooks/useFeatureFlag';
import { useSidebarMenu } from '#hooks/useSidebarMenu';

export function StartPageRedirect() {
  const { isNarrowWidth } = useResponsive();
  const { startPath } = useSidebarMenu();

  const isMzMobile = useFeatureFlag('mzMobile');
  const narrowPath = isMzMobile ? '/home' : '/budget';

  return <Navigate to={isNarrowWidth ? narrowPath : startPath} replace />;
}
