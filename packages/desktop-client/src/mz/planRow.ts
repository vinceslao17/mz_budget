import * as monthUtils from '@actual-app/core/shared/months';

/** The last day of a month as a number, for "by the 31st". */
export function lastDayOfMonth(month: string) {
  return Number(monthUtils.lastDayOfMonth(month).slice(8));
}

export function ordinal(day: number) {
  const suffix =
    day % 100 >= 11 && day % 100 <= 13
      ? 'th'
      : ({ 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th');
  return `${day}${suffix}`;
}
