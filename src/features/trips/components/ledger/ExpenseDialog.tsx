'use client';

import { type ComponentProps, useEffect, useMemo, useState } from 'react';

import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { createId } from '../../db';
import { CURRENCIES, currencyForCountry } from '../../ledger';
import { Trip, TripExpense } from '../../types';

const CATEGORIES = ['식비', '교통', '숙박', '쇼핑', '관광', '기타'];
const FIELD =
  'border-input bg-card focus:border-ring h-11 w-full rounded-xl border px-3.5 text-base outline-none md:text-sm';

export default function ExpenseDialog({
  open,
  onOpenChange,
  trip,
  expense,
  onSave,
  onDelete,
  busy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  expense?: TripExpense;
  onSave: (expense: TripExpense) => Promise<void>;
  onDelete?: () => Promise<void>;
  busy: boolean;
}) {
  const members = trip.ledger.members;
  const initialDate = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (today >= trip.startDate && today <= (trip.endDate ?? trip.startDate)) return today;
    return trip.startDate;
  }, [trip.endDate, trip.startDate]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(currencyForCountry(trip.countryCode));
  const [paidBy, setPaidBy] = useState('');
  const [splitBetween, setSplitBetween] = useState<string[]>([]);
  const [date, setDate] = useState(initialDate);
  const [category, setCategory] = useState('식비');
  const [memo, setMemo] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(expense?.title ?? '');
    setAmount(expense ? String(expense.amount) : '');
    setCurrency(expense?.currency ?? currencyForCountry(trip.countryCode));
    setPaidBy(expense?.paidBy ?? members[0]?.id ?? '');
    setSplitBetween(expense?.splitBetween ?? members.map((member) => member.id));
    setDate(expense?.date ?? initialDate);
    setCategory(expense?.category ?? '식비');
    setMemo(expense?.memo ?? '');
  }, [expense, initialDate, members, open, trip.countryCode]);

  const numericAmount = Number(amount);
  const valid =
    title.trim() &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    paidBy &&
    splitBetween.length > 0 &&
    date;

  const toggleMember = (memberId: string, checked: boolean) =>
    setSplitBetween((current) =>
      checked ? [...current, memberId] : current.filter((id) => id !== memberId)
    );

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogTitle>{expense ? '지출 편집' : '지출 추가'}</DialogTitle>
        <DialogDescription>결제한 사람과 함께 나눌 사람을 선택하세요.</DialogDescription>

        <form
          className="mt-5 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!valid || busy) return;
            await onSave({
              id: expense?.id ?? createId(),
              title: title.trim(),
              amount: numericAmount,
              currency,
              paidBy,
              splitBetween,
              date,
              category,
              memo: memo.trim() || undefined,
              createdAt: expense?.createdAt ?? Date.now(),
            });
          }}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="사용 내역"
              maxLength={50}
              autoFocus
            />
            <SelectField
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="분류"
            >
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </SelectField>
          </div>

          <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
            <SelectField
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              aria-label="통화"
            >
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} · {item.label}
                </option>
              ))}
            </SelectField>
            <Input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="금액"
            />
          </div>

          <label className="block">
            <span className="text-footnote text-muted-foreground mb-1.5 block px-1">
              결제한 사람
            </span>
            <SelectField value={paidBy} onChange={(event) => setPaidBy(event.target.value)}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </SelectField>
          </label>

          <fieldset>
            <div className="mb-2 flex items-center justify-between px-1">
              <legend className="text-footnote text-muted-foreground">함께 나눌 사람</legend>
              <button
                type="button"
                className="text-primary text-footnote"
                onClick={() => setSplitBetween(members.map((member) => member.id))}
              >
                전체 선택
              </button>
            </div>
            <div
              className="bg-background grid gap-px overflow-hidden rounded-xl border"
              style={{
                gridTemplateColumns: `repeat(${Math.min(members.length, 3)}, minmax(0, 1fr))`,
              }}
            >
              {members.map((member) => {
                const checked = splitBetween.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className="bg-card flex min-h-11 cursor-pointer items-center gap-2 px-3"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(value) => toggleMember(member.id, value === true)}
                    />
                    <span className="text-subheadline truncate">{member.name}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <Textarea
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            placeholder="메모 (선택)"
            className="min-h-20"
          />

          <div className="flex items-center justify-between gap-3 pt-1">
            {expense && onDelete ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={onDelete}>
                삭제
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                취소
              </Button>
              <Button type="submit" disabled={!valid || busy}>
                {busy ? '저장 중…' : '저장'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SelectField({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative min-w-0">
      <select className={cn(FIELD, 'appearance-none pr-11', className)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        strokeWidth={2}
        className="text-foreground pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
      />
    </div>
  );
}
