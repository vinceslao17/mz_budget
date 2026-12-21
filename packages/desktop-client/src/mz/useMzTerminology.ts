import { useEffect } from 'react';

import i18n from 'i18next';

import { useFeatureFlag } from '#hooks/useFeatureFlag';

import { MZ_TERMINOLOGY_EVENT, setMzTerminology } from './brand';

/** Applies the `mzTerminology` flag to all translated text. */
export function useMzTerminology() {
  const isEnabled = useFeatureFlag('mzTerminology');

  useEffect(() => {
    setMzTerminology(isEnabled);
    i18n.emit(MZ_TERMINOLOGY_EVENT);
  }, [isEnabled]);
}
