'use client';

import { useState } from 'react';

import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { createId } from '../../db';
import { CURRENCIES, currencyDecimals } from '../../ledger';
import { LedgerMember, TripDeposit } from '../../types';

import LedgerSelect from './LedgerSelect';

export default function DepositDialog({
  members,
  deposit,
  busy,
  onClose,
  onSave,
  onDelete,
}: {
  members: LedgerMember[];
  deposit?: TripDeposit;
  busy: boolean;
  onClose: () => void;
  onSave: (deposit: TripDeposit) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const recipient = members.find((member) => member.name === '나') ?? members[0];
  const [from, setFrom] = useState(deposit?.from ?? '');
  const [to, setTo] = useState(deposit?.to ?? recipient?.id ?? '');
  const [currency, setCurrency] = useState(deposit?.currency ?? 'KRW');
  const [amount, setAmount] = useState(deposit ? String(deposit.amount) : '');
  const [date, setDate] = useState(() => deposit?.date ?? format(new Date(), 'yyyy-MM-dd'));
  const [memo, setMemo] = useState(deposit?.memo ?? '');
  const numericAmount = Number(amount);
  const step = 10 ** -currencyDecimals(currency);
  const valid =
    from &&
    to &&
    from !== to &&
    date &&
    Number.isFinite(numericAmount) &&
    numericAmount >= step &&
    numericAmount === Number(numericAmount.toFixed(currencyDecimals(currency)));

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogTitle>{deposit ? '입금 편집' : '입금 추가'}</DialogTitle>
        <DialogDescription>여행 경비로 받은 금액을 기록하세요.</DialogDescription>

        <form
          className="mt-5 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!valid || busy) return;
            await onSave({
              id: deposit?.id ?? createId(),
              from,
              to,
              currency,
              amount: numericAmount,
              date,
              memo: memo.trim() || undefined,
              createdAt: deposit?.createdAt ?? Date.now(),
            });
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <label className="min-w-0">
              <span className="text-footnote text-muted-foreground mb-1.5 block px-1">
                보낸 사람
              </span>
              <LedgerSelect value={from} onChange={(event) => setFrom(event.target.value)}>
                <option value="" disabled>
                  선택
                </option>
                {members.map((member) => (
                  <option key={member.id} value={member.id} disabled={member.id === to}>
                    {member.name}
                  </option>
                ))}
              </LedgerSelect>
            </label>
            <label className="min-w-0">
              <span className="text-footnote text-muted-foreground mb-1.5 block px-1">
                받은 사람
              </span>
              <LedgerSelect value={to} onChange={(event) => setTo(event.target.value)}>
                {members.map((member) => (
                  <option key={member.id} value={member.id} disabled={member.id === from}>
                    {member.name}
                  </option>
                ))}
              </LedgerSelect>
            </label>
          </div>
          <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
            <LedgerSelect
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              aria-label="통화"
            >
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} · {item.label}
                </option>
              ))}
            </LedgerSelect>
            <Input
              aria-label="입금액"
              type="number"
              inputMode="decimal"
              min={step}
              step={step}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="입금액"
            />
          </div>
          <Input
            aria-label="입금일"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <Textarea
            aria-label="메모"
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            placeholder="메모 (선택)"
          />

          <div className="flex items-center justify-end gap-2">
            {deposit && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive mr-auto"
                disabled={busy}
                onClick={() => onDelete(deposit.id)}
              >
                삭제
              </Button>
            )}
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
              취소
            </Button>
            <Button type="submit" disabled={!valid || busy}>
              {busy ? '저장 중…' : '저장'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
