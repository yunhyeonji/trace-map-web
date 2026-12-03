import { createId } from './db';
import { LedgerMember, Trip, TripDeposit, TripExpense, TripLedger } from './types';

export const CURRENCIES = [
  { code: 'KRW', label: '원', decimals: 0 },
  { code: 'USD', label: '달러', decimals: 2 },
  { code: 'JPY', label: '엔', decimals: 0 },
  { code: 'EUR', label: '유로', decimals: 2 },
  { code: 'CNY', label: '위안', decimals: 2 },
  { code: 'VND', label: '동', decimals: 0 },
  { code: 'THB', label: '바트', decimals: 2 },
] as const;

const DEFAULT_CURRENCY_BY_COUNTRY: Record<string, string> = {
  KR: 'KRW',
  US: 'USD',
  JP: 'JPY',
  CN: 'CNY',
  VN: 'VND',
  TH: 'THB',
  FR: 'EUR',
  DE: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  PT: 'EUR',
};

export const currencyForCountry = (countryCode: string) =>
  DEFAULT_CURRENCY_BY_COUNTRY[countryCode] ?? 'KRW';

export const currencyDecimals = (currency: string) =>
  CURRENCIES.find((item) => item.code === currency)?.decimals ?? 2;

export const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency,
    minimumFractionDigits: currencyDecimals(currency),
    maximumFractionDigits: currencyDecimals(currency),
  }).format(amount);

export function emptyLedger(
  trip?: Pick<Trip, 'companions'>
): TripLedger & { deposits: TripDeposit[] } {
  const names = ['나', ...(trip?.companions ?? [])].filter(
    (name, index, all) => name.trim() && all.indexOf(name) === index
  );
  return {
    members: names.map((name) => ({ id: createId(), name })),
    expenses: [],
    deposits: [],
  };
}

export function normalizeLedger(value: TripLedger | undefined, trip?: Pick<Trip, 'companions'>) {
  if (
    !value ||
    !Array.isArray(value.members) ||
    !value.members.length ||
    !Array.isArray(value.expenses)
  ) {
    return emptyLedger(trip);
  }
  return { ...value, deposits: Array.isArray(value.deposits) ? value.deposits : [] };
}

export interface Settlement {
  from: LedgerMember;
  to: LedgerMember;
  amount: number;
  currency: string;
}

/**
 * 각 지출을 통화 최소 단위(원/센트)로 바꾼 뒤 1/N 한다.
 * 나머지 최소 단위는 선택된 멤버 순서대로 배분해 합계가 언제나 정확히 맞는다.
 */
export function calculateSettlements(ledger: TripLedger): Settlement[] {
  const members = new Map(ledger.members.map((member) => [member.id, member]));
  const deposits = ledger.deposits ?? [];
  const currencies = new Set([...ledger.expenses, ...deposits].map((entry) => entry.currency));

  return [...currencies].flatMap((currency) => {
    const factor = 10 ** currencyDecimals(currency);
    const balances = new Map(ledger.members.map((member) => [member.id, 0]));

    ledger.expenses
      .filter((expense) => expense.currency === currency)
      .forEach((expense) => {
        const participants = expense.splitBetween.filter((id) => members.has(id));
        if (!members.has(expense.paidBy) || !participants.length) return;

        const total = Math.round(expense.amount * factor);
        balances.set(expense.paidBy, (balances.get(expense.paidBy) ?? 0) + total);
        const baseShare = Math.floor(total / participants.length);
        const remainder = total - baseShare * participants.length;
        participants.forEach((id, index) => {
          const share = baseShare + (index < remainder ? 1 : 0);
          balances.set(id, (balances.get(id) ?? 0) - share);
        });
      });

    for (const deposit of deposits) {
      if (deposit.currency !== currency || !members.has(deposit.from) || !members.has(deposit.to)) {
        continue;
      }
      const amount = Math.round(deposit.amount * factor);
      balances.set(deposit.from, (balances.get(deposit.from) ?? 0) + amount);
      balances.set(deposit.to, (balances.get(deposit.to) ?? 0) - amount);
    }

    const debtors = [...balances]
      .filter(([, balance]) => balance < 0)
      .map(([id, balance]) => ({ id, amount: -balance }));
    const creditors = [...balances]
      .filter(([, balance]) => balance > 0)
      .map(([id, balance]) => ({ id, amount: balance }));
    const result: Settlement[] = [];
    let debtorIndex = 0;
    let creditorIndex = 0;

    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const debtor = debtors[debtorIndex]!;
      const creditor = creditors[creditorIndex]!;
      const amount = Math.min(debtor.amount, creditor.amount);
      const from = members.get(debtor.id);
      const to = members.get(creditor.id);
      if (from && to && amount > 0) result.push({ from, to, amount: amount / factor, currency });
      debtor.amount -= amount;
      creditor.amount -= amount;
      if (debtor.amount === 0) debtorIndex += 1;
      if (creditor.amount === 0) creditorIndex += 1;
    }
    return result;
  });
}

export function totalByCurrency(entries: Pick<TripExpense, 'amount' | 'currency'>[]) {
  return entries.reduce<Record<string, number>>((totals, entry) => {
    totals[entry.currency] = (totals[entry.currency] ?? 0) + entry.amount;
    return totals;
  }, {});
}
