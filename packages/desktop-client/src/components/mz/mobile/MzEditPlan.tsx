import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgCheveronDown } from '@actual-app/components/icons/v1';
import { Input } from '@actual-app/components/input';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { CategoryGroupEntity } from '@actual-app/core/types/models';

import {
  useReorderCategoryGroupMutation,
  useReorderCategoryMutation,
  useSaveCategoryGroupMutation,
  useSaveCategoryMutation,
} from '#budget';
import { rem } from '#mz/mobileType';

/** Edit mode: add, rename, reorder and hide categories and groups. */
export function MzEditPlan({ groups }: { groups: CategoryGroupEntity[] }) {
  const { t } = useTranslation();
  const saveCategory = useSaveCategoryMutation();
  const saveGroup = useSaveCategoryGroupMutation();
  const moveCategory = useReorderCategoryMutation();
  const moveGroup = useReorderCategoryGroupMutation();
  const expense = groups.filter(group => !group.is_income);
  const incomeId = groups.find(group => group.is_income)?.id ?? null;

  /** Ids are moved before `targetId`; null means the end of the list. */
  function targetFor(ids: string[], index: number, step: -1 | 1) {
    return step === -1 ? ids[index - 1] : (ids[index + 2] ?? null);
  }

  return (
    <View
      data-testid="mz-edit-plan"
      style={{ padding: '0 0 170px', overflowY: 'auto', flex: 1 }}
    >
      {expense.map((group, groupIndex) => {
        const categories = group.categories ?? [];
        return (
          <View key={group.id} style={{ flexShrink: 0 }}>
            <EditRow
              isGroup
              name={group.name}
              isHidden={Boolean(group.hidden)}
              isFirst={groupIndex === 0}
              isLast={groupIndex === expense.length - 1}
              onRename={name => saveGroup.mutate({ group: { ...group, name } })}
              onToggle={() =>
                saveGroup.mutate({
                  group: { ...group, hidden: !group.hidden },
                })
              }
              onMove={step =>
                moveGroup.mutate({
                  id: group.id,
                  targetId:
                    targetFor(
                      expense.map(g => g.id),
                      groupIndex,
                      step,
                    ) ?? incomeId,
                })
              }
            />
            {categories.map((category, index) => (
              <EditRow
                key={category.id}
                name={category.name}
                isHidden={Boolean(category.hidden)}
                isFirst={index === 0}
                isLast={index === categories.length - 1}
                onRename={name =>
                  saveCategory.mutate({ category: { ...category, name } })
                }
                onToggle={() =>
                  saveCategory.mutate({
                    category: { ...category, hidden: !category.hidden },
                  })
                }
                onMove={step =>
                  moveCategory.mutate({
                    id: category.id,
                    groupId: group.id,
                    targetId: targetFor(
                      categories.map(c => c.id),
                      index,
                      step,
                    ),
                  })
                }
              />
            ))}
            <AddName
              label={t('Add category to {{name}}', { name: group.name })}
              placeholder={t('New category name')}
              onAdd={name =>
                saveCategory.mutate({
                  category: {
                    id: 'new',
                    name,
                    group: group.id,
                    is_income: false,
                    hidden: false,
                  },
                })
              }
            />
          </View>
        );
      })}
      <AddName
        label={t('Add category group')}
        placeholder={t('New category group name')}
        onAdd={name =>
          saveGroup.mutate({ group: { id: 'new', name, categories: [] } })
        }
      />
    </View>
  );
}

function EditRow({
  name,
  isGroup,
  isHidden,
  isFirst,
  isLast,
  onRename,
  onToggle,
  onMove,
}: {
  name: string;
  isGroup?: boolean;
  isHidden: boolean;
  isFirst: boolean;
  isLast: boolean;
  onRename: (name: string) => void;
  onToggle: () => void;
  onMove: (step: -1 | 1) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);

  function save() {
    const value = draft?.trim();
    if (value && value !== name) onRename(value);
    setDraft(null);
  }

  return (
    <View
      data-testid="mz-edit-row"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
        minHeight: 52,
        padding: '0 4px 0 14px',
        borderBottom: `1px solid ${theme.tableBorder}`,
        backgroundColor: isGroup
          ? theme.mobilePageBackground
          : theme.tableBackground,
      }}
    >
      {draft == null ? (
        <Button
          variant="bare"
          aria-label={t('Rename {{name}}', { name })}
          onPress={() => setDraft(name)}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            justifyContent: 'flex-start',
            padding: 0,
            textAlign: 'left',
            fontSize: rem(isGroup ? 20 : 19),
            fontWeight: isGroup ? 700 : 400,
            color: isHidden ? theme.tableTextSubdued : theme.tableText,
          }}
        >
          {name}
        </Button>
      ) : (
        <Input
          autoFocus
          aria-label={t('New name for {{name}}', { name })}
          value={draft}
          onChangeValue={setDraft}
          onEnter={save}
          onEscape={() => setDraft(null)}
          onBlur={save}
          style={{ flex: 1, minWidth: 0, height: 44, fontSize: rem(19) }}
        />
      )}
      <Button
        variant="bare"
        aria-label={
          isHidden ? t('Show {{name}}', { name }) : t('Hide {{name}}', { name })
        }
        onPress={onToggle}
        style={{ minWidth: 52, height: 44, fontSize: rem(15) }}
      >
        {isHidden ? <Trans>Show</Trans> : <Trans>Hide</Trans>}
      </Button>
      {([-1, 1] as const).map(step => (
        <Button
          key={step}
          variant="bare"
          aria-label={
            step === -1
              ? t('Move {{name}} up', { name })
              : t('Move {{name}} down', { name })
          }
          isDisabled={step === -1 ? isFirst : isLast}
          onPress={() => onMove(step)}
          style={{ width: 44, height: 44, justifyContent: 'center' }}
        >
          <SvgCheveronDown
            width={16}
            height={16}
            style={step === -1 ? { transform: 'rotate(180deg)' } : undefined}
          />
        </Button>
      ))}
    </View>
  );
}

function AddName({
  label,
  placeholder,
  onAdd,
}: {
  label: string;
  placeholder: string;
  onAdd: (name: string) => void;
}) {
  const [isOpen, setOpen] = useState(false);

  if (!isOpen) {
    return (
      <Button
        variant="bare"
        onPress={() => setOpen(true)}
        style={{
          flexShrink: 0,
          minHeight: 48,
          padding: '0 14px',
          justifyContent: 'flex-start',
          fontSize: rem(16),
          color: theme.pageTextPositive,
        }}
      >
        + {label}
      </Button>
    );
  }

  return (
    <Input
      autoFocus
      aria-label={placeholder}
      placeholder={placeholder}
      onEnter={value => {
        if (value.trim()) onAdd(value.trim());
        setOpen(false);
      }}
      onEscape={() => setOpen(false)}
      onBlur={() => setOpen(false)}
      style={{ flexShrink: 0, height: 44, margin: 4, fontSize: rem(19) }}
    />
  );
}
