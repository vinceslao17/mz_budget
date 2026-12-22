import type { ReactNode } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgClose } from '@actual-app/components/icons/v1';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

/** A bottom sheet for the phone screens. */
export function MzSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={isOpen => !isOpen && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        backgroundColor: theme.overlayBackground,
        display: 'flex',
        alignItems: 'flex-end',
      }}
    >
      <Modal style={{ width: '100%' }}>
        <Dialog aria-label={title} style={{ outline: 'none' }}>
          <View
            style={{
              maxHeight: '85dvh',
              overflowY: 'auto',
              backgroundColor: theme.mobilePageBackground,
              borderRadius: '18px 18px 0 0',
              padding: '12px 14px calc(20px + env(safe-area-inset-bottom))',
              gap: 12,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: theme.pageTextDark,
                }}
              >
                {title}
              </span>
              <Button variant="bare" aria-label={t('Close')} onPress={onClose}>
                <SvgClose width={12} height={12} />
              </Button>
            </View>
            {children}
          </View>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
