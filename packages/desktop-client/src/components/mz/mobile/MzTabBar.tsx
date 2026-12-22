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

import { setNotificationInset } from '#notifications/notificationsSlice';
import { useDispatch } from '#redux';

const BAR_HEIGHT = 62;

/** YNAB-style phone navigation: five tabs and a floating add button. */
export function MzTabBar() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const dispatch = useDispatch();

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
        <SvgAdd width={16} height={16} />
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
          height: BAR_HEIGHT,
          paddingBottom: 'env(safe-area-inset-bottom)',
          backgroundColor: theme.mobileNavBackground,
          borderTop: `1px solid ${theme.menuBorder}`,
        }}
      >
        {tabs.map(({ name, path, Icon }) => (
          <NavLink
            key={path}
            to={path}
            style={({ isActive }) => ({
              ...styles.noTapHighlight,
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              fontSize: 11,
              textDecoration: 'none',
              color: isActive
                ? theme.mobileNavItemSelected
                : theme.mobileNavItem,
            })}
          >
            <Icon width={20} height={20} />
            {name}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

const addButtonStyle: CSSProperties = {
  position: 'fixed',
  right: 16,
  bottom: `calc(${BAR_HEIGHT + 12}px + env(safe-area-inset-bottom))`,
  zIndex: 101,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '12px 18px',
  borderRadius: 30,
  fontWeight: 700,
  textDecoration: 'none',
  backgroundColor: theme.buttonPrimaryBackground,
  color: theme.buttonPrimaryText,
  ...styles.shadowLarge,
};
