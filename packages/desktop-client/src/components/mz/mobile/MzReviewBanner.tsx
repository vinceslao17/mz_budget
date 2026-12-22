import { Trans } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgCheveronRight } from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { useNavigate } from '#hooks/useNavigate';
import { useQuery } from '#hooks/useQuery';
import { reviewQueueQuery } from '#mz/reviewQueue';

export function MzReviewBanner() {
  const navigate = useNavigate();
  const { data } = useQuery<TransactionEntity>(reviewQueueQuery, []);
  const count = data?.length ?? 0;
  if (count === 0) return null;

  return (
    <Button
      variant="bare"
      onPress={() => void navigate('/review')}
      style={{
        justifyContent: 'space-between',
        padding: 14,
        borderRadius: 14,
        flexShrink: 0,
        fontWeight: 700,
        backgroundColor: theme.noticeBackgroundLight,
        color: theme.noticeTextDark,
      }}
    >
      <span>
        <Trans count={count}>{{ count }} transactions to review</Trans>
      </span>
      <SvgCheveronRight width={16} height={16} />
    </Button>
  );
}
