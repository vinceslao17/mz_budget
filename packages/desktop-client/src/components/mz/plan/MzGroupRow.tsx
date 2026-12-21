import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import {
  SvgAdd,
  SvgCheveronDown,
  SvgCheveronRight,
  SvgDotsHorizontalTriple,
} from '@actual-app/components/icons/v1';
import { Input } from '@actual-app/components/input';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { CategoryGroupEntity } from '@actual-app/core/types/models';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { useFormat } from '#hooks/useFormat';
import { envelopeBudget } from '#spreadsheet/bindings';

import { PLAN_COLUMNS } from './planLayout';

type MzGroupRowProps = {
  group: CategoryGroupEntity;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onAddCategory: (name: string) => void;
  onSaveGroup: (group: CategoryGroupEntity) => void;
  onDeleteGroup: (id: CategoryGroupEntity['id']) => void;
};

/** A category group header with totals (UX-SPEC §6). */
export function MzGroupRow({
  group,
  isCollapsed,
  onToggleCollapse,
  onAddCategory,
  onSaveGroup,
  onDeleteGroup,
}: MzGroupRowProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const budgeted =
    useEnvelopeSheetValue(envelopeBudget.groupBudgeted(group.id)) ?? 0;
  const activity =
    useEnvelopeSheetValue(envelopeBudget.groupSumAmount(group.id)) ?? 0;
  const balance =
    useEnvelopeSheetValue(envelopeBudget.groupBalance(group.id)) ?? 0;

  const [isAdding, setIsAdding] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const totalStyle = {
    ...styles.tnum,
    ...PLAN_COLUMNS.amount,
    textAlign: 'right' as const,
    fontWeight: 600,
    color: theme.tableRowHeaderText,
  };

  return (
    <>
      <View
        role="row"
        className="mz-plan-row"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 38,
          flexShrink: 0,
          marginTop: 12,
          backgroundColor: theme.tableRowHeaderBackground,
          borderRadius: 6,
          opacity: group.hidden ? 0.45 : 1,
        }}
      >
        <View
          role="rowheader"
          style={{
            ...PLAN_COLUMNS.category,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <Button
            variant="bare"
            aria-expanded={!isCollapsed}
            aria-label={
              isCollapsed
                ? t('Expand {{name}}', { name: group.name })
                : t('Collapse {{name}}', { name: group.name })
            }
            onPress={onToggleCollapse}
            style={{ padding: 6 }}
          >
            {isCollapsed ? (
              <SvgCheveronRight width={12} height={12} />
            ) : (
              <SvgCheveronDown width={12} height={12} />
            )}
          </Button>
          {isRenaming ? (
            <Input
              autoFocus
              defaultValue={group.name}
              aria-label={t('Group name')}
              onEnter={value => {
                if (value.trim()) onSaveGroup({ ...group, name: value.trim() });
                setIsRenaming(false);
              }}
              onEscape={() => setIsRenaming(false)}
              onBlur={() => setIsRenaming(false)}
              style={{ flex: 1 }}
            />
          ) : (
            <span
              onDoubleClick={() => setIsRenaming(true)}
              style={{
                fontWeight: 600,
                color: theme.tableRowHeaderText,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {group.name}
            </span>
          )}
          <Button
            variant="bare"
            className="mz-plan-row-action"
            aria-label={t('Add a category to {{name}}', { name: group.name })}
            onPress={() => setIsAdding(true)}
          >
            <SvgAdd width={10} height={10} />
          </Button>
          <Button
            ref={menuTriggerRef}
            variant="bare"
            className="mz-plan-row-action"
            aria-label={t('Group menu for {{name}}', { name: group.name })}
            onPress={() => setIsMenuOpen(true)}
          >
            <SvgDotsHorizontalTriple width={12} height={12} />
          </Button>
          <Popover
            triggerRef={menuTriggerRef}
            isOpen={isMenuOpen}
            onOpenChange={() => setIsMenuOpen(false)}
            placement="bottom start"
          >
            <Menu
              items={[
                { name: 'rename', text: t('Rename') },
                {
                  name: 'toggle-visibility',
                  text: group.hidden ? t('Show') : t('Hide'),
                },
                { name: 'delete', text: t('Delete') },
              ]}
              onMenuSelect={name => {
                setIsMenuOpen(false);
                if (name === 'rename') setIsRenaming(true);
                if (name === 'toggle-visibility') {
                  onSaveGroup({ ...group, hidden: !group.hidden });
                }
                if (name === 'delete') onDeleteGroup(group.id);
              }}
            />
          </Popover>
        </View>
        <span style={totalStyle}>{format(budgeted, 'financial')}</span>
        <span style={totalStyle}>{format(activity, 'financial')}</span>
        <span style={{ ...totalStyle, paddingRight: 22 }}>
          {format(balance, 'financial')}
        </span>
      </View>
      {isAdding && (
        <View style={{ padding: '6px 0 6px 28px', maxWidth: 360 }}>
          <Input
            autoFocus
            placeholder={t('New category name')}
            aria-label={t('New category name')}
            onEnter={value => {
              if (value.trim()) onAddCategory(value.trim());
              setIsAdding(false);
            }}
            onEscape={() => setIsAdding(false)}
            onBlur={() => setIsAdding(false)}
          />
        </View>
      )}
    </>
  );
}
