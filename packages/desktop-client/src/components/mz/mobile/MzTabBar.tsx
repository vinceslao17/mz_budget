import type { ComponentType, CSSProperties } from 'react';
import { useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import {
  SvgAdd,
  SvgCreditCard,
  SvgHome,
  SvgPiggyBank,
  SvgReports,
  SvgWallet,
} from '@actual-app/components/icons/v1';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { q } from '@actual-app/core/shared/query';
import type { TransactionEntity } from '@actual-app/core/types/models';

import { useQuery } from '#hooks/useQuery';
import { rem } from '#mz/mobileType';
import { setNotificationInset } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

const BAR_HEIGHT = 72;

/** YNAB-style phone navigation: five tabs and a floating add button. */
export function MzTabBar() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const dispatch = useDispatch();
  const { data: unapproved } = useQuery<TransactionEntity>(
    () =>
      q('transactions')
        .filter({ mz_unapproved: true })
        .options({ splits: 'inline' })
        .select('id'),
    [],
  );
  const badge = unapproved?.length ?? 0;

  useEffect(() => {
    if (!isNarrowWidth) return;
    dispatch(setNotificationInset({ inset: { bottom: BAR_HEIGHT + 80 } }));
    return () => {
      dispatch(setNotificationInset(null));
    };
  }, [dispatch, isNarrowWidth]);

  if (!isNarrowWidth) return null;

  const tabs: Array<{
    name: string;
    path: string;
    Icon: ComponentType<{ width: number; height: number }>;
  }> = [
    { name: t('Home'), path: '/home', Icon: SvgHome },
    { name: t('Plan'), path: '/budget', Icon: SvgWallet },
    { name: t('Spending'), path: '/spending', Icon: SvgCreditCard },
    { name: t('Accounts'), path: '/accounts', Icon: SvgPiggyBank },
    { name: t('Reflect'), path: '/reports', Icon: SvgReports },
  ];

  return (
    <>
      <NavLink to="/transactions/new" style={addButtonStyle}>
        <SvgAdd width={14} height={14} />
        <span>
          <Trans>Transaction</Trans>
        </span>
      </NavLink>
      <nav
        data-testid="mz-tab-bar"
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 100,
          display: 'flex',
          height: `calc(${BAR_HEIGHT}px + env(safe-area-inset-bottom))`,
          paddingBottom: 'env(safe-area-inset-bottom)',
          backgroundColor: theme.mobileNavBackground,
          borderTop: `1px solid ${theme.menuBorder}`,
        }}
      >
        {tabs.map(({ name, path, Icon }) => (
          <NavLink
            key={path}
            to={path}
            style={{
              ...styles.noTapHighlight,
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              fontSize: rem(14),
              textDecoration: 'none',
            }}
          >
            {({ isActive }) => (
              <span
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive
                    ? theme.mobileNavItemSelected
                    : theme.mobileNavItem,
                }}
              >
                <span
                  data-testid={isActive ? 'mz-tab-highlight' : undefined}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 54,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: isActive
                      ? theme.pillBackgroundSelected
                      : 'transparent',
                    color: isActive ? theme.pillTextSelected : 'inherit',
                  }}
                >
                  <Icon width={22} height={22} />
                  {path === '/home' && badge > 0 && (
                    <span
                      data-testid="mz-home-badge"
                      aria-label={t('{{count}} to approve', { count: badge })}
                      style={{
                        position: 'absolute',
                        top: -4,
                        left: 30,
                        minWidth: 20,
                        height: 18,
                        padding: '0 5px',
                        borderRadius: 9,
                        textAlign: 'center',
                        fontSize: rem(12),
                        fontWeight: 700,
                        lineHeight: '18px',
                        // A solid red badge: the error pair, swapped.
                        // oxlint-disable-next-line actual/theme-token-roles
                        backgroundColor: theme.errorText,
                        // oxlint-disable-next-line actual/theme-token-roles
                        color: theme.errorBackground,
                      }}
                    >
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </span>
                {name}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

const addButtonStyle: CSSProperties = {
  position: 'fixed',
  right: 14,
  bottom: `calc(${BAR_HEIGHT + 14}px + env(safe-area-inset-bottom))`,
  zIndex: 101,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  minWidth: 150,
  minHeight: 44,
  padding: '0 16px',
  borderRadius: 10,
  fontSize: rem(16),
  fontWeight: 700,
  textDecoration: 'none',
  backgroundColor: theme.buttonPrimaryBackground,
  color: theme.buttonPrimaryText,
  ...styles.shadowLarge,
};
