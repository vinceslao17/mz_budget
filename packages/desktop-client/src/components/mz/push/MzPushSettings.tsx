import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Select } from '@actual-app/components/select';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { Link } from '#components/common/Link';
import { SettingsGroup } from '#components/settings/SettingsGroup';
import { useAccounts } from '#hooks/useAccounts';
import { useMetadataPref } from '#hooks/useMetadataPref';
import {
  enableNotifications,
  loadDevice,
  pairDevice,
  saveDevice,
} from '#mz/push';
import type { PushDevice } from '#mz/push';

/** Settings → Payment notifications: pair this phone and pick accounts. */
export function MzPushSettings() {
  const { t } = useTranslation();
  const [budgetId] = useMetadataPref('id');
  const [budgetName] = useMetadataPref('budgetName');
  const { data: accounts = [] } = useAccounts();
  const [device, setDevice] = useState(loadDevice);
  const [message, setMessage] = useState('');

  // The header value to paste into the phone automation.
  const authorization = ['Bearer', device?.ingestKey].join(' ');

  const options: Array<[string, string]> = [
    ['', t('Not in this budget')],
    ...accounts
      .filter(account => !account.closed)
      .map(account => [account.id, account.name] as [string, string]),
  ];

  function update(next: PushDevice) {
    saveDevice(next);
    setDevice(next);
  }

  async function run(action: () => Promise<void>, done: string) {
    try {
      await action();
      setMessage(done);
    } catch (error) {
      setMessage(
        t('It did not work ({{reason}}).', {
          reason: error instanceof Error ? error.message : 'unknown',
        }),
      );
    }
  }

  function accountPicker(kind: 'personal' | 'shared', label: string) {
    if (!device) return null;
    const target = device[kind];
    const isHere = target?.budgetId === budgetId;
    return (
      <View style={{ gap: 4, alignSelf: 'stretch' }}>
        <span style={{ fontWeight: 600 }}>{label}</span>
        <Select
          options={options}
          value={isHere ? (target?.accountId ?? '') : ''}
          onChange={accountId => {
            const account = accounts.find(a => a.id === accountId);
            update({
              ...device,
              [kind]:
                account && budgetId
                  ? {
                      budgetId,
                      budgetName: budgetName ?? '',
                      accountId,
                      accountName: account.name,
                    }
                  : undefined,
            });
          }}
        />
        {target && !isHere && (
          <span style={{ fontSize: 13, color: theme.pageTextSubdued }}>
            {t('Now set to {{budget}} · {{account}}', {
              budget: target.budgetName,
              account: target.accountName,
            })}
          </span>
        )}
      </View>
    );
  }

  return (
    <SettingsGroup
      title={t('Payment notifications')}
      description={t(
        'Get a notification when you pay, then approve the payment. On iPhone, add MZ Budget to the Home Screen first.',
      )}
    >
      {!device ? (
        <Button
          onPress={() =>
            void run(
              async () => update(await pairDevice(navigator.platform)),
              t('Phone paired.'),
            )
          }
        >
          <Trans>Pair this phone</Trans>
        </Button>
      ) : (
        <View style={{ gap: 10, alignItems: 'flex-start', width: '100%' }}>
          {accountPicker('personal', t('My account'))}
          {accountPicker('shared', t('Shared account'))}
          <Button
            variant="primary"
            onPress={() =>
              void run(
                () => enableNotifications(device),
                t('Notifications are on.'),
              )
            }
          >
            <Trans>Turn on notifications</Trans>
          </Button>
          <span style={{ fontSize: 13 }}>
            <Trans>For the phone automation (keep the key private):</Trans>
          </span>
          <code style={{ userSelect: 'all', wordBreak: 'break-all' }}>
            {`${window.location.origin}/mz-push/ingest`}
          </code>
          <code style={{ userSelect: 'all', wordBreak: 'break-all' }}>
            {authorization}
          </code>
          <Link variant="internal" to="/pending">
            <Trans>Payments to approve</Trans>
          </Link>
        </View>
      )}
      {message && <span role="status">{message}</span>}
    </SettingsGroup>
  );
}
