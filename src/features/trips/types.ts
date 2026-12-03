export interface Place {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  memo?: string;
}

export interface LedgerMember {
  id: string;
  name: string;
}

export interface TripExpense {
  id: string;
  title: string;
  /** 통화의 기본 단위로 입력한 금액. KRW 12,000원은 12000, USD 12.50달러는 12.5 */
  amount: number;
  currency: string;
  paidBy: string;
  splitBetween: string[];
  /** YYYY-MM-DD */
  date: string;
  category: string;
  memo?: string;
  createdAt: number;
}

export interface TripDeposit {
  id: string;
  from: string;
  to: string;
  amount: number;
  currency: string;
  date: string;
  memo?: string;
  createdAt: number;
}

export interface TripLedger {
  members: LedgerMember[];
  expenses: TripExpense[];
  deposits?: TripDeposit[];
}

export interface Trip {
  id: string;
  title: string;
  countryCode: string;
  city?: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD, 당일치기면 비워둔다 */
  endDate?: string;
  places: Place[];
  photoIds: string[];
  coverPhotoId?: string;
  story: string;
  companions: string[];
  tags: string[];
  ledger: TripLedger;
  createdAt: number;
  updatedAt: number;
}

export type TripDraft = Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>;

export interface Photo {
  id: string;
  blob: Blob;
  width: number;
  height: number;
}
