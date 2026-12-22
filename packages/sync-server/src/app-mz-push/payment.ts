/** Turns what a phone automation captured into a pending payment. */
export type Payment = {
  /** Integer cents; negative is money out. */
  amount: number;
  payee: string;
  currency: string;
  account: 'personal' | 'shared';
};

type Body = Record<string, unknown>;

const AMOUNT =
  /(€|\$|£|\bEUR\b|\bUSD\b|\bGBP\b|\bCHF\b)\s*(\d[\d.,\s]*\d|\d)|(\d[\d.,]*)\s*(€|\$|£|\bEUR\b|\bUSD\b|\bGBP\b|\bCHF\b)/i;
const DECLINED = /declined|rifiutat|negat[oa]|non riuscit/i;
const INCOMING = /received|ricevut|accredit|refund|rimbors/i;

const CURRENCIES: Record<string, string> = { '€': 'EUR', $: 'USD', '£': 'GBP' };

/** "1.234,56", "1,234.56", "12,5" or "12" → cents. */
export function toCents(text: string): number | null {
  const digits = text.replace(/[^\d.,]/g, '');
  const decimals = /[.,](\d{1,2})$/.exec(digits);
  const whole = decimals ? digits.slice(0, decimals.index) : digits;
  const cents = Number(
    whole.replace(/[.,]/g, '') + (decimals?.[1] ?? '').padEnd(2, '0'),
  );
  return digits && Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 200) : '';
}

export function parsePayment(body: Body): Payment | null {
  const title = text(body.title);
  const message = text(body.text);
  const all = `${title} ${message}`;
  if (DECLINED.test(all)) return null;

  const found = AMOUNT.exec(text(body.amount) || all) ?? null;
  const raw =
    typeof body.amount === 'number'
      ? body.amount.toFixed(2)
      : found
        ? (found[2] ?? found[3])
        : text(body.amount);
  const cents = toCents(raw);
  if (cents == null) return null;

  const symbol = (found?.[1] ?? found?.[4] ?? 'EUR').toUpperCase();
  const fromMessage = /(?:\bat\b|\bpresso\b|\bda\b)\s+(.+?)(?:[.\n]|$)/i.exec(
    message,
  )?.[1];
  const payee =
    text(body.merchant) ||
    (title && !AMOUNT.test(title) && !/^revolut$/i.test(title) ? title : '') ||
    fromMessage ||
    '';

  return {
    amount: INCOMING.test(all) ? cents : -cents,
    payee,
    currency: CURRENCIES[symbol] ?? symbol,
    account: body.account === 'shared' ? 'shared' : 'personal',
  };
}
