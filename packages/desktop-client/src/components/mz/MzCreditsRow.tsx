import { Trans, useTranslation } from 'react-i18next';

import { Link } from '#components/common/Link';
import { SettingsRow } from '#components/settings/SettingsRow';

/** About → Credits: MIT attribution to the Actual Budget project. */
export function MzCreditsRow() {
  const { t } = useTranslation();

  return (
    <SettingsRow
      title={t('Credits')}
      description={
        <Trans>
          MZ Budget is a personal fork of{' '}
          <Link
            variant="external"
            to="https://github.com/actualbudget/actual"
            linkColor="purple"
          >
            Actual Budget
          </Link>
          , built by the Actual Budget contributors and released under the MIT
          license. Thank you to everyone who made it.
        </Trans>
      }
    />
  );
}
