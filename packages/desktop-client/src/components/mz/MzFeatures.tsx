import { Trans, useTranslation } from 'react-i18next';

import { FeatureToggle } from '#components/settings/Experimental';
import { SettingsGroup } from '#components/settings/SettingsGroup';

/** Settings → MZ Budget: switches for each YNAB-style feature (UX-SPEC §12). */
export function MzFeatures() {
  const { t } = useTranslation();

  return (
    <SettingsGroup
      title={t('MZ Budget features')}
      description={t(
        'Turn off a feature to get back the original Actual Budget screen.',
      )}
    >
      <FeatureToggle flag="mzTerminology">
        <Trans>
          YNAB-style terms (Ready to Assign, Assigned, Plan, Reflect)
        </Trans>
      </FeatureToggle>
      <FeatureToggle flag="mzPlan">
        <Trans>
          YNAB-style Plan screen (one month, Ready to Assign pill, focused
          views)
        </Trans>
      </FeatureToggle>
      <FeatureToggle flag="mzRegister">
        <Trans>Approve imported transactions</Trans>
      </FeatureToggle>
      <FeatureToggle flag="mzMobile">
        <Trans>YNAB-style phone screens (Home, Plan, card review)</Trans>
      </FeatureToggle>
    </SettingsGroup>
  );
}
