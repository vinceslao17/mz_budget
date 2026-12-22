import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgCheveronRight } from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { MonthSummary } from '#components/mz/plan/MzInspector';
import { MobilePageHeader, Page } from '#components/Page';
import { useCategories } from '#hooks/useCategories';
import { useNavigate } from '#hooks/useNavigate';
import { usePlanCounts } from '#mz/planStore';

import { MzMonthScope } from './MzMonthScope';
import { MzReadyToAssign } from './MzReadyToAssign';
import { MzReviewBanner } from './MzReviewBanner';
import { useCategorySnapshot } from './useCategorySnapshot';

export function MzHomePage() {
  return (
    <MzMonthScope isCurrentMonthOnly>
      {({ month }) => <Home month={month} />}
    </MzMonthScope>
  );
}

function Home({ month }: { month: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: { grouped } = { grouped: [] } } = useCategories();
  const { overspent } = usePlanCounts();

  const links = [
    [t('Schedules'), '/schedules'],
    [t('Payees'), '/payees'],
    [t('Bank Sync'), '/bank-sync'],
    [t('Settings'), '/settings'],
  ] as const;

  return (
    <Page header={<MobilePageHeader title={t('Home')} />} padding={0}>
      {grouped
        .filter(group => !group.is_income && !group.hidden)
        .flatMap(group => group.categories ?? [])
        .filter(category => !category.hidden)
        .map(category => (
          <Collect key={category.id} category={category} month={month} />
        ))}
      <View
        data-testid="mz-home"
        style={{ padding: '10px 10px 170px', gap: 10, overflowY: 'auto' }}
      >
        <MzReadyToAssign onAssign={() => void navigate('/budget?assign=1')} />
        <MzReviewBanner />
        {overspent > 0 && (
          <Button
            variant="bare"
            onPress={() => void navigate('/budget')}
            style={{
              justifyContent: 'space-between',
              padding: 14,
              borderRadius: 14,
              flexShrink: 0,
              fontWeight: 700,
              backgroundColor: theme.errorBackground,
              color: theme.errorTextDark,
            }}
          >
            <span>
              <Trans count={overspent}>
                {{ count: overspent }} overspent categories
              </Trans>
            </span>
            <SvgCheveronRight width={16} height={16} />
          </Button>
        )}
        <MonthSummary month={month} />
        <View
          style={{
            backgroundColor: theme.tableBackground,
            borderRadius: 12,
            flexShrink: 0,
          }}
        >
          {links.map(([label, path]) => (
            <Button
              key={path}
              variant="bare"
              onPress={() => void navigate(path)}
              style={{ justifyContent: 'space-between', padding: 14 }}
            >
              <span>{label}</span>
              <SvgCheveronRight width={14} height={14} />
            </Button>
          ))}
        </View>
      </View>
    </Page>
  );
}

/** Publishes a category's state for the alerts, without drawing anything. */
function Collect({
  category,
  month,
}: {
  category: CategoryEntity;
  month: string;
}) {
  useCategorySnapshot(category, month);
  return null;
}
