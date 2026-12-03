'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';

import { WalletCards } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import EmptyState from '@/features/trips/components/EmptyState';
import ExpenseBook from '@/features/trips/components/ledger/ExpenseBook';
import { useTrips } from '@/features/trips/store';

export default function TripExpensesPage() {
  const { id } = useParams<{ id: string }>();
  const { getTrip, ready } = useTrips();

  if (!ready) {
    return (
      <div className="container max-w-3xl space-y-4 py-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const trip = getTrip(id);
  if (!trip) {
    return (
      <div className="container py-16">
        <EmptyState
          icon={<WalletCards />}
          title="기록을 찾을 수 없음"
          description="삭제되었거나 다른 브라우저에서 만든 기록입니다."
          action={
            <Button asChild variant="link">
              <Link href="/trips">기록으로 돌아가기</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <ExpenseBook trip={trip} />;
}
