export type FlightScope = 'domestic' | 'international';
export type CabinClass = 'Economy' | 'Business';
export type PaymentMethod = 'esewa' | 'khalti' | 'fonepay';
export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED';

export interface Airport {
  code: string;
  city: string;
  name: string;
  country: string;
  scope: FlightScope;
}

export interface FlightSchedule {
  id: string;
  flightNumber: string;
  airline: string;
  airlineCode: string;
  scope: FlightScope;
  from: string;
  fromCity: string;
  to: string;
  toCity: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  aircraft: string;
  stops: number;
  stopCity?: string;
  baggageKg: number;
  handCarryKg: number;
  baseFareNpr: number;
  airportTaxNpr: number;
  seatsAvailable: number;
  refundable: boolean;
  mealIncluded: boolean;
  mountainViewSide?: 'Left Window' | 'Right Window';
}

export interface FlightQuote extends FlightSchedule {
  cabinClass: CabinClass;
  passengers: number;
  departureDate: string;
  perPassengerNpr: number;
  totalFareNpr: number;
  totalTaxNpr: number;
  grandTotalNpr: number;
  grandTotalUsd: number;
}

export interface PassengerDetail {
  fullName: string;
  nationality: 'Nepali' | 'Indian' | 'International';
  documentNumber: string;
  gender: 'Male' | 'Female' | 'Other';
}

export interface BookingRecord {
  pnr: string;
  status: BookingStatus;
  createdAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  flight: FlightQuote;
  contactEmail: string;
  contactPhone: string;
  passengers: PassengerDetail[];
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  gatewayMode?: 'sandbox' | 'live';
  amountNpr: number;
  amountUsd: number;
}

export interface ChatSuggestion {
  label: string;
  scope: FlightScope;
  from: string;
  to: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: ChatSuggestion[];
}
