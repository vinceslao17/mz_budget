import { useState } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { SvgClose } from '@actual-app/components/icons/v1';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type { CategoryEntity } from '@actual-app/core/types/models';

import { useEnvelopeSheetValue } from '#components/budget/envelope/EnvelopeBudgetComponents';
import { NotesButton } from '#components/NotesButton';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';
import { useNotes } from '#hooks/useNotes';
import type { AutoAssignCategory, AutoAssignOption } from '#mz/autoAssign';
import {
  AUTO_ASSIGN_OPTIONS,
  AVERAGE_MONTHS,
  planAutoAssign,
} from '#mz/autoAssign';
import type { FocusedView } from '#mz/plan';
import { matchesFocusedView } from '#mz/plan';
import { usePlanSnapshots } from '#mz/planStore';
import { computeTarget } from '#mz/targets';
import { useMonthHistory } from '#mz/useMonthHistory';
import type { MonthValues } from '#mz/useMonthHistory';
import { useMzSnooze, useMzTarget } from '#mz/useMzTargets';
import { envelopeBudget } from '#spreadsheet/bindings';

import { MzTargetEditor } from './MzTargetEditor';
import { useTargetText } from './useTargetText';

export type AutoAssignChanges = Array<{ category: string; amount: number }>;

type MzInspectorProps = {
  month: string;
  firstMonth: string;
  view: FocusedView;
  selected: CategoryEntity | null;
  onClearSelection: () => void;
  onApply: (changes: AutoAssignChanges) => void;
};

/** The right-hand Inspector of the Plan (UX-SPEC §7). */
export function MzInspector({
  month,
  firstMonth,
  view,
  selected,
  onClearSelection,
  onApply,
}: MzInspectorProps) {
  const snapshots = usePlanSnapshots();
  const autoAssignInput = useAutoAssignInput(month, firstMonth);

  return (
    <View
      data-testid="mz-inspector"
      style={{
        gap: 12,
        position: 'sticky',
        top: 12,
        flexShrink: 0,
      }}
    >
      {selected ? (
        <CategoryDetails
          key={selected.id}
          category={selected}
          month={month}
          onClose={onClearSelection}
          autoAssign={
            <AutoAssign
              categories={autoAssignInput([selected.id])}
              onApply={onApply}
              isSingle
            />
          }
        />
      ) : (
        <>
          <MonthSummary month={month} />
          <AutoAssign
            categories={autoAssignInput(
              [...snapshots.entries()]
                .filter(([, snapshot]) => matchesFocusedView(snapshot, view))
                .map(([id]) => id),
            )}
            onApply={onApply}
          />
        </>
      )}
    </View>
  );
}

/** What Auto-Assign needs to know about the given categories. */
export function useAutoAssignInput(month: string, firstMonth: string) {
  const snapshots = usePlanSnapshots();
  const history = useMonthHistory(month, AVERAGE_MONTHS, firstMonth);

  return function autoAssignInput(ids: string[]): AutoAssignCategory[] {
    return ids.flatMap(id => {
      const snapshot = snapshots.get(id);
      if (!snapshot) return [];
      return [
        {
          id,
          budgeted: snapshot.budgeted,
          activity: snapshot.activity,
          balance: snapshot.balance,
          needed: snapshot.needed,
          overfundedBy: snapshot.overfundedBy,
          lastMonthBudgeted: history[0]?.get(`budget-${id}`) ?? 0,
          lastMonthActivity: history[0]?.get(`sum-amount-${id}`) ?? 0,
          history: historyFor(history, id),
        },
      ];
    });
  };
}

function historyFor(history: MonthValues[], id: string) {
  return history.map(values => ({
    budgeted: values.get(`budget-${id}`) ?? 0,
    activity: values.get(`sum-amount-${id}`) ?? 0,
  }));
}

function Card({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: theme.tableBackground,
        border: `1px solid ${theme.tableBorder}`,
        borderRadius: 12,
        padding: 14,
        gap: 8,
      }}
    >
      <View
        style={{
          fontSize: 12,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.4,
          color: theme.tableHeaderText,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {title}
      </View>
      {children}
    </View>
  );
}

function Line({
  label,
  value,
  isStrong,
}: {
  label: ReactNode;
  value: number;
  isStrong?: boolean;
}) {
  const format = useFormat();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        color: theme.tableText,
        fontWeight: isStrong ? 700 : 400,
      }}
    >
      <span>{label}</span>
      <span style={styles.tnum}>{format(value, 'financial')}</span>
    </View>
  );
}

export function MonthSummary({ month }: { month: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const assigned = -(useEnvelopeSheetValue(envelopeBudget.totalBudgeted) ?? 0);
  const activity = useEnvelopeSheetValue(envelopeBudget.totalSpent) ?? 0;
  const available = useEnvelopeSheetValue(envelopeBudget.totalBalance) ?? 0;
  const leftOver = available - assigned - activity;
  return (
    <Card
      title={t("{{month}}'s Summary", {
        month: monthUtils.format(month, 'MMMM', locale),
      })}
    >
      <Line label={t('Left Over from Last Month')} value={leftOver} />
      <Line
        label={t('Assigned in {{month}}', {
          month: monthUtils.format(month, 'MMMM', locale),
        })}
        value={assigned}
      />
      <Line label={t('Activity')} value={activity} />
      <Line label={t('Available')} value={available} isStrong />
    </Card>
  );
}

type AutoAssignProps = {
  categories: AutoAssignCategory[];
  onApply: (changes: AutoAssignChanges) => void;
  isSingle?: boolean;
};

export function AutoAssign({ categories, onApply, isSingle }: AutoAssignProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const [preview, setPreview] = useState<AutoAssignOption | null>(null);

  const labels: Record<AutoAssignOption, string> = {
    underfunded: t('Underfunded'),
    'assigned-last-month': t('Assigned Last Month'),
    'spent-last-month': t('Spent Last Month'),
    'average-assigned': t('Average Assigned'),
    'average-spent': t('Average Spent'),
    'reduce-overfunding': t('Reduce Overfunding'),
    'reset-available': t('Reset Available Amount'),
    'reset-assigned': t('Reset Assigned Amount'),
  };

  const plans = AUTO_ASSIGN_OPTIONS.map(option => ({
    option,
    plan: planAutoAssign(option, categories),
  }));
  const previewPlan = plans.find(p => p.option === preview)?.plan;

  return (
    <Card title={t('Auto-Assign')}>
      {plans.map(({ option, plan }) => {
        const isEmpty = plan.changes.length === 0;
        return (
          <Button
            key={option}
            variant="bare"
            isDisabled={isEmpty}
            aria-label={`${labels[option]}: ${format(plan.total, 'financial-with-sign')}`}
            onPress={() =>
              isSingle ? onApply(plan.changes) : setPreview(option)
            }
            style={{
              justifyContent: 'space-between',
              padding: '6px 8px',
              borderRadius: 6,
              backgroundColor:
                preview === option ? theme.tableRowBackgroundHover : undefined,
            }}
          >
            <span>{labels[option]}</span>
            <span
              style={{
                ...styles.tnum,
                color: isEmpty ? theme.tableTextSubdued : theme.tableText,
              }}
            >
              {format(plan.total, 'financial-with-sign')}
            </span>
          </Button>
        );
      })}
      {previewPlan && preview && (
        <View
          style={{
            borderTop: `1px solid ${theme.tableBorder}`,
            paddingTop: 10,
            gap: 8,
          }}
        >
          <span style={{ fontSize: 13, color: theme.pageTextSubdued }}>
            {t('{{option}} changes {{count}} categories by {{amount}}.', {
              option: labels[preview],
              count: previewPlan.changes.length,
              amount: format(previewPlan.total, 'financial-with-sign'),
            })}
          </span>
          <View
            style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}
          >
            <Button variant="bare" onPress={() => setPreview(null)}>
              <Trans>Cancel</Trans>
            </Button>
            <Button
              variant="primary"
              onPress={() => {
                onApply(previewPlan.changes);
                setPreview(null);
              }}
            >
              <Trans>Assign</Trans>
            </Button>
          </View>
        </View>
      )}
    </Card>
  );
}

type CategoryDetailsProps = {
  category: CategoryEntity;
  month: string;
  onClose: () => void;
  autoAssign: ReactNode;
  /** The phone sheet already shows the name and a close button. */
  isInSheet?: boolean;
};

export function CategoryDetails({
  category,
  month,
  onClose,
  autoAssign,
  isInSheet,
}: CategoryDetailsProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const locale = useLocale();
  const snapshot = usePlanSnapshots().get(category.id);
  const [target, setTarget] = useMzTarget(category.id);
  const [isSnoozed, setSnoozed] = useMzSnooze(category.id, month);
  const [isEditing, setIsEditing] = useState(false);
  const targetText = useTargetText();
  const note = useNotes(category.id);

  const balance = snapshot?.balance ?? 0;
  const budgeted = snapshot?.budgeted ?? 0;
  const activity = snapshot?.activity ?? 0;
  const result = target
    ? computeTarget(target, month, { balance, budgeted, activity })
    : null;
  const previousName = monthUtils.format(
    monthUtils.prevMonth(month),
    'MMMM',
    locale,
  );

  return (
    <>
      <Card
        title={
          isInSheet ? (
            t('Balance')
          ) : (
            <>
              <span
                style={{
                  textTransform: 'none',
                  letterSpacing: 0,
                  fontSize: 16,
                  color: theme.pageTextDark,
                }}
              >
                {category.name}
              </span>
              <Button variant="bare" aria-label={t('Close')} onPress={onClose}>
                <SvgClose width={10} height={10} />
              </Button>
            </>
          )
        }
      >
        <Line label={t('Available Balance')} value={balance} isStrong />
        <Line
          label={t('Cash Left Over From {{month}}', { month: previousName })}
          value={balance - budgeted - activity}
        />
        <Line label={t('Assigned This Month')} value={budgeted} />
        <Line label={t('Cash Spending')} value={activity} />
      </Card>

      <Card title={t('Target')}>
        {isEditing ? (
          <MzTargetEditor
            month={month}
            target={target}
            onSave={next => {
              setTarget(next);
              setIsEditing(false);
            }}
            onDelete={() => {
              setTarget(null);
              setIsEditing(false);
            }}
            onCancel={() => setIsEditing(false)}
          />
        ) : target && result ? (
          <View style={{ gap: 8 }}>
            <span style={{ color: theme.tableText }}>
              {targetText.summary(target)}
            </span>
            <View
              role="progressbar"
              aria-label={t('Target progress')}
              aria-valuenow={isSnoozed ? 0 : result.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: theme.tableBorder,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${isSnoozed ? 0 : result.progress}%`,
                  height: '100%',
                  backgroundColor:
                    result.needed > 0
                      ? theme.templateNumberUnderFunded
                      : theme.templateNumberFunded,
                }}
              />
            </View>
            <span style={{ fontSize: 13, color: theme.pageTextSubdued }}>
              {targetText.status(result, isSnoozed)}
            </span>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Button onPress={() => setIsEditing(true)}>
                <Trans>Edit Target</Trans>
              </Button>
              <Button variant="bare" onPress={() => setSnoozed(!isSnoozed)}>
                {isSnoozed ? t('Unsnooze') : t('Snooze this month')}
              </Button>
            </View>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <span style={{ fontSize: 13, color: theme.pageTextSubdued }}>
              <Trans>
                How much do you need for {{ name: category.name }}? Set a target
                and MZ Budget tells you what to assign each month.
              </Trans>
            </span>
            <Button variant="primary" onPress={() => setIsEditing(true)}>
              <Trans>Create Target</Trans>
            </Button>
          </View>
        )}
        {result && !isEditing && result.needed > 0 && !isSnoozed && (
          <span
            style={{
              ...styles.tnum,
              fontSize: 12,
              color: theme.pageTextSubdued,
            }}
          >
            {t('Assign {{amount}} to stay on track.', {
              amount: format(result.needed, 'financial'),
            })}
          </span>
        )}
      </Card>

      {autoAssign}

      <Card
        title={
          <>
            <span>
              <Trans>Notes</Trans>
            </span>
            <NotesButton id={category.id} width={13} height={13} />
          </>
        }
      >
        <span
          style={{
            fontSize: 13,
            whiteSpace: 'pre-wrap',
            color: note ? theme.tableText : theme.tableTextSubdued,
          }}
        >
          {note || t('Enter a note…')}
        </span>
      </Card>
    </>
  );
}
