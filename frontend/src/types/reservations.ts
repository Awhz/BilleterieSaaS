export type ReservationFolderStatus =
  | 'BROUILLON'
  | 'EN_ATTENTE'
  | 'PARTIELLEMENT_PAYE'
  | 'CLOTURE'
  | 'ANNULE';

export interface Contact {
  id: string;
  lastName: string;
  firstName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductOption {
  id: string;
  code: string;
  label: string;
  priceTtc: number;
  isActive: boolean;
  familyId: string;
}

export interface SessionOption {
  id: string;
  label: string;
  date: string;
  gauge: number;
  soldTickets: number;
  productId: string;
  isActive: boolean;
  room?: {
    code: string;
    label: string;
  };
}

export interface PaymentModeOption {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
}

export interface ReservationFolderContact {
  id: string;
  isPrimary: boolean;
  contact: Contact;
}

export interface ReservationFolderItem {
  id: string;
  productId: string;
  sessionId: string | null;
  quantity: number;
  unitPrice: number;
  totalTtc: number;
  product: {
    id: string;
    code: string;
    label: string;
    priceTtc: number;
  };
  session: {
    id: string;
    label: string;
    date: string;
    gauge: number;
    soldTickets: number;
    room?: {
      code: string;
      label: string;
    };
  } | null;
}

export interface ReservationPayment {
  id: string;
  amount: number;
  paidAt: string;
  reference: string | null;
  note: string | null;
  paymentMode: {
    id: string;
    code: string;
    label: string;
  };
}

export interface ReservationFolder {
  id: string;
  number: string;
  status: ReservationFolderStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  contacts: ReservationFolderContact[];
  items: ReservationFolderItem[];
  payments: ReservationPayment[];
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
}
