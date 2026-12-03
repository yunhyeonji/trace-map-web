'use client';

import { useMemo, useState } from 'react';

import Link from 'next/link';

import { ArrowDownLeft, ArrowLeft, Plus, ReceiptText, Trash2, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { GroupedButtonRow, GroupedRow, GroupedSection } from '@/components/ui/grouped-list';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

import { createId } from '../../db';
import { calculateSettlements, formatMoney, normalizeLedger, totalByCurrency } from '../../ledger';
import { useTrips } from '../../store';
import { Trip, TripDeposit, TripExpense, TripLedger } from '../../types';

import DepositDialog from './DepositDialog';
import ExpenseDialog from './ExpenseDialog';

export default function ExpenseBook({ trip }: { trip: Trip }) {
  const { saveLedger } = useTrips();
  const toast = useToast();
  const ledger = normalizeLedger(trip.ledger, trip);
  const [memberName, setMemberName] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<TripExpense>();
  const [depositDialog, setDepositDialog] = useState<{ deposit?: TripDeposit }>();
  const [busy, setBusy] = useState(false);

  const members = useMemo(
    () => new Map(ledger.members.map((member) => [member.id, member])),
    [ledger.members]
  );
  const totals = totalByCurrency(ledger.expenses);
  const deposits = [...ledger.deposits].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );
  const depositTotals = Object.entries(totalByCurrency(deposits));
  const hasEntries = ledger.expenses.length > 0 || deposits.length > 0;
  const settlements = calculateSettlements(ledger);
  const expenses = [...ledger.expenses].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );

  const persist = async (next: TripLedger, success?: string) => {
    setBusy(true);
    try {
      await saveLedger(trip.id, next);
      if (success) toast(success);
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : '저장하지 못했습니다', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openNewExpense = () => {
    setSelectedExpense(undefined);
    setDialogOpen(true);
  };

  return (
    <div className="container max-w-3xl py-6 md:py-10">
      <header className="mb-7 flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild aria-label="여행으로 돌아가기">
          <Link href={`/trips/${trip.id}`}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-footnote truncate">{trip.title}</p>
          <h1 className="text-title1">여행 가계부</h1>
        </div>
        <Button onClick={openNewExpense} disabled={busy || !ledger.members.length}>
          <Plus /> 지출 추가
        </Button>
      </header>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.85fr)]">
        <main className="min-w-0 space-y-8">
          <section className="bg-primary text-primary-foreground rounded-2xl p-5 shadow-sm">
            <p className="text-footnote opacity-75">총 지출</p>
            {Object.keys(totals).length ? (
              <div className="mt-2 space-y-1">
                {Object.entries(totals).map(([currency, amount]) => (
                  <p key={currency} className="text-title2 tabular">
                    {formatMoney(amount, currency)}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-title2 mt-2">아직 지출이 없어요</p>
            )}
            <p className="text-footnote mt-3 opacity-75">
              {ledger.expenses.length}건 · {ledger.members.length}명
            </p>
          </section>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-body font-semibold">입금 내역</h2>
              <Button
                variant="soft"
                size="sm"
                disabled={busy || ledger.members.length < 2}
                onClick={() => setDepositDialog({})}
              >
                <Plus /> 입금 추가
              </Button>
            </div>
            <GroupedSection>
              {deposits.length ? (
                <>
                  <GroupedRow className="flex-wrap">
                    <span className="text-footnote text-muted-foreground">총 입금</span>
                    <span className="text-body tabular ml-auto text-right font-semibold">
                      {depositTotals
                        .map(([currency, amount]) => formatMoney(amount, currency))
                        .join(' · ')}
                    </span>
                  </GroupedRow>
                  {deposits.map((deposit) => (
                    <GroupedButtonRow
                      key={deposit.id}
                      onClick={() => setDepositDialog({ deposit })}
                    >
                      <span className="bg-highlight-soft text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
                        <ArrowDownLeft className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-body block truncate">
                          {members.get(deposit.from)?.name ?? '알 수 없음'} →{' '}
                          {members.get(deposit.to)?.name ?? '알 수 없음'}
                        </span>
                        <span className="text-muted-foreground text-footnote block truncate">
                          {deposit.date}
                          {deposit.memo && ` · ${deposit.memo}`}
                        </span>
                      </span>
                      <span className="text-primary text-body tabular shrink-0">
                        +{formatMoney(deposit.amount, deposit.currency)}
                      </span>
                    </GroupedButtonRow>
                  ))}
                </>
              ) : (
                <GroupedRow>
                  <span className="text-muted-foreground text-subheadline">
                    {ledger.members.length < 2
                      ? '함께한 사람을 추가하면 입금을 기록할 수 있어요.'
                      : '아직 기록한 입금이 없어요.'}
                  </span>
                </GroupedRow>
              )}
            </GroupedSection>
          </div>

          <GroupedSection header="지출 내역">
            {expenses.length ? (
              expenses.map((expense) => {
                const payer = members.get(expense.paidBy);
                return (
                  <GroupedButtonRow
                    key={expense.id}
                    onClick={() => {
                      setSelectedExpense(expense);
                      setDialogOpen(true);
                    }}
                  >
                    <span className="bg-primary-soft text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
                      <ReceiptText className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-body block truncate">{expense.title}</span>
                      <span className="text-muted-foreground text-footnote block truncate">
                        {expense.date} · {payer?.name ?? '알 수 없음'} 결제 · {expense.category}
                      </span>
                    </span>
                    <span className="text-body tabular shrink-0">
                      {formatMoney(expense.amount, expense.currency)}
                    </span>
                  </GroupedButtonRow>
                );
              })
            ) : (
              <div className="px-5 py-10 text-center">
                <ReceiptText className="text-muted-foreground/50 mx-auto size-8" />
                <p className="text-body mt-3">쓴 금액을 기록해 보세요</p>
                <p className="text-muted-foreground text-footnote mt-1">
                  결제자와 나눌 사람을 선택하면 정산 금액을 계산합니다.
                </p>
                <Button variant="soft" size="sm" className="mt-4" onClick={openNewExpense}>
                  첫 지출 추가
                </Button>
              </div>
            )}
          </GroupedSection>
        </main>

        <aside className="space-y-8 md:sticky md:top-[calc(var(--header-height)+1.5rem)] md:self-start">
          <GroupedSection
            header="현재 기준 정산"
            footer={
              hasEntries
                ? '기록한 지출과 입금을 같은 통화끼리 정산합니다. 지출을 추가하면 금액이 달라집니다.'
                : undefined
            }
          >
            {settlements.length ? (
              settlements.map((item, index) => (
                <GroupedRow key={`${item.currency}-${index}`} className="flex-wrap gap-x-2">
                  <span className="text-body font-medium">{item.from.name}</span>
                  <span className="text-muted-foreground text-footnote">→</span>
                  <span className="text-body font-medium">{item.to.name}</span>
                  <span className="text-primary text-body tabular ml-auto font-semibold">
                    {formatMoney(item.amount, item.currency)}
                  </span>
                </GroupedRow>
              ))
            ) : (
              <GroupedRow>
                <span className="text-muted-foreground text-subheadline">
                  {hasEntries ? '서로 보낼 금액이 없습니다.' : '지출을 추가하면 표시됩니다.'}
                </span>
              </GroupedRow>
            )}
          </GroupedSection>

          <GroupedSection
            header="함께한 사람"
            footer="지출이나 입금에 기록된 사람은 삭제할 수 없습니다."
          >
            {ledger.members.map((member, index) => {
              const inUse =
                ledger.deposits.some(
                  (deposit) => deposit.from === member.id || deposit.to === member.id
                ) ||
                ledger.expenses.some(
                  (expense) =>
                    expense.paidBy === member.id || expense.splitBetween.includes(member.id)
                );
              return (
                <GroupedRow key={member.id} className="before:right-4">
                  <span className="bg-highlight-soft text-primary flex size-8 items-center justify-center rounded-full">
                    <Users className="size-4" />
                  </span>
                  <span className="text-body min-w-0 flex-1 truncate">{member.name}</span>
                  <button
                    type="button"
                    aria-label={`${member.name} 삭제`}
                    disabled={busy || inUse || (index === 0 && member.name === '나')}
                    className="text-muted-foreground hover:text-destructive rounded-lg p-2 disabled:opacity-20"
                    onClick={() =>
                      persist(
                        {
                          ...ledger,
                          members: ledger.members.filter((item) => item.id !== member.id),
                        },
                        `${member.name}님을 삭제했습니다`
                      )
                    }
                  >
                    <Trash2 className="size-4" />
                  </button>
                </GroupedRow>
              );
            })}
            <form
              className="before:bg-border relative flex min-h-11 items-center gap-2 px-4 py-2.5 before:absolute before:top-0 before:right-4 before:left-4 before:h-px"
              onSubmit={(event) => {
                event.preventDefault();
                const name = memberName.trim();
                if (!name || ledger.members.some((member) => member.name === name)) return;
                persist(
                  { ...ledger, members: [...ledger.members, { id: createId(), name }] },
                  `${name}님을 추가했습니다`
                ).then((saved) => saved && setMemberName(''));
              }}
            >
              <Input
                value={memberName}
                onChange={(event) => setMemberName(event.target.value)}
                placeholder="인원 추가"
                maxLength={20}
                className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
              />
              <Button type="submit" size="sm" variant="ghost" disabled={!memberName.trim() || busy}>
                추가
              </Button>
            </form>
          </GroupedSection>
        </aside>
      </div>

      {depositDialog && (
        <DepositDialog
          members={ledger.members}
          deposit={depositDialog.deposit}
          busy={busy}
          onClose={() => setDepositDialog(undefined)}
          onSave={async (deposit) => {
            const saved = await persist(
              {
                ...ledger,
                deposits: [...ledger.deposits.filter((item) => item.id !== deposit.id), deposit],
              },
              depositDialog.deposit ? '입금을 수정했습니다' : '입금을 추가했습니다'
            );
            if (saved) setDepositDialog(undefined);
          }}
          onDelete={async (id) => {
            const saved = await persist(
              { ...ledger, deposits: ledger.deposits.filter((item) => item.id !== id) },
              '입금을 삭제했습니다'
            );
            if (saved) setDepositDialog(undefined);
          }}
        />
      )}

      <ExpenseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        trip={{ ...trip, ledger }}
        expense={selectedExpense}
        busy={busy}
        onSave={async (expense) => {
          const saved = await persist(
            {
              ...ledger,
              expenses: [...ledger.expenses.filter((item) => item.id !== expense.id), expense],
            },
            selectedExpense ? '지출을 수정했습니다' : '지출을 추가했습니다'
          );
          if (saved) setDialogOpen(false);
        }}
        onDelete={
          selectedExpense
            ? async () => {
                const saved = await persist(
                  {
                    ...ledger,
                    expenses: ledger.expenses.filter((item) => item.id !== selectedExpense.id),
                  },
                  '지출을 삭제했습니다'
                );
                if (saved) setDialogOpen(false);
              }
            : undefined
        }
      />
    </div>
  );
}
