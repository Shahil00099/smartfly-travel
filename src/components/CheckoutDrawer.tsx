import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Printer, ShieldCheck, X } from 'lucide-react';
import type {
  BookingRecord,
  FlightQuote,
  PassengerDetail,
  PaymentMethod,
} from '../types/travel.ts';
import { FonepayQrSvg } from './FonepayQrSvg.tsx';
import { SmartFlyLogo } from './SmartFlyLogo.tsx';

interface CheckoutDrawerProps {
  flight: FlightQuote | null;
  existingBooking?: BookingRecord | null;
  customLogoUrl?: string | null;
  onClose: () => void;
  onBookingCompleted: (booking: BookingRecord) => void;
}

interface GatewaySessionResponse {
  method: PaymentMethod;
  mode: 'sandbox' | 'live';
  transactionUuid: string;
  merchantCode: string;
  amountNpr: number;
  signature: string;
  qrPayload?: string;
  pidx?: string;
  expiresAt: string;
}

export function CheckoutDrawer({
  flight,
  existingBooking,
  customLogoUrl,
  onClose,
  onBookingCompleted,
}: CheckoutDrawerProps) {
  const [step, setStep] = useState<'passengers' | 'payment' | 'confirmed'>('passengers');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('+977 98');
  const [passengers, setPassengers] = useState<PassengerDetail[]>([]);
  const [booking, setBooking] = useState<BookingRecord | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('esewa');
  const [gatewaySession, setGatewaySession] = useState<GatewaySessionResponse | null>(null);
  const [walletIdentifier, setWalletIdentifier] = useState('9806800001');
  const [otpOrPin, setOtpOrPin] = useState('1122');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingBooking) {
      setBooking(existingBooking);
      setStep(existingBooking.status === 'CONFIRMED' ? 'confirmed' : 'payment');
      setError(null);
      return;
    }

    if (flight) {
      setBooking(null);
      setStep('passengers');
      setError(null);
      setPassengers(
        Array.from({ length: flight.passengers }, () => ({
          fullName: '',
          nationality: 'Nepali',
          documentNumber: '',
          gender: 'Male',
        }))
      );
    }
  }, [flight, existingBooking]);

  const activeFlight = booking?.flight || flight;
  if (!activeFlight) return null;

  const initiatePaymentSession = async (pnr: string, method: PaymentMethod) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pnr, method }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initialize payment gateway.');
      }
      setGatewaySession(data.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment initialization failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePassengerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flight) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/bookings/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flightId: flight.id,
          departureDate: flight.departureDate,
          cabinClass: flight.cabinClass,
          contactEmail,
          contactPhone,
          passengers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Please check traveler details.');
      }
      setBooking(data.booking);
      setStep('payment');
      await initiatePaymentSession(data.booking.pnr, paymentMethod);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save traveler details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMethodChange = async (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method === 'esewa') {
      setWalletIdentifier('9806800001');
      setOtpOrPin('1122');
    } else if (method === 'khalti') {
      setWalletIdentifier('9800000001');
      setOtpOrPin('1111');
    }
    if (booking) {
      await initiatePaymentSession(booking.pnr, method);
    }
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !gatewaySession) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pnr: booking.pnr,
          method: paymentMethod,
          transactionUuid: gatewaySession.transactionUuid,
          merchantCode: gatewaySession.merchantCode,
          signature: gatewaySession.signature,
          walletIdentifier,
          otpOrPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Payment verification failed.');
      }
      setBooking(data.booking);
      setStep('confirmed');
      onBookingCompleted(data.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-2xl bg-white h-full overflow-y-auto clean-scroll shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Flight checkout and payment"
      >
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              {step === 'passengers' && 'Traveler Details'}
              {step === 'payment' && 'Nepal Digital Payment'}
              {step === 'confirmed' && 'Confirmed E-Ticket'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular truncate">
              {activeFlight.airline} {activeFlight.flightNumber} · {activeFlight.from} → {activeFlight.to} · {activeFlight.departureDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout drawer"
            className="w-10 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Track */}
        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 sm:gap-4 text-xs font-medium">
          <span className={step === 'passengers' ? 'text-[#C81E32] font-semibold' : 'text-slate-500'}>
            01. Travelers
          </span>
          <span aria-hidden="true" className="text-slate-300">/</span>
          <span className={step === 'payment' ? 'text-[#C81E32] font-semibold' : 'text-slate-500'}>
            02. Payment
          </span>
          <span aria-hidden="true" className="text-slate-300">/</span>
          <span className={step === 'confirmed' ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
            03. E-Ticket
          </span>
        </div>

        {/* Drawer Body */}
        <div className="p-4 sm:p-6 flex-1 space-y-5 sm:space-y-6">
          {/* Fare Summary Strip */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">
                {activeFlight.fromCity} ({activeFlight.from}) → {activeFlight.toCity} ({activeFlight.to})
              </div>
              <div className="font-mono-tabular text-sm font-semibold text-slate-900 mt-0.5">
                {activeFlight.departureTime} – {activeFlight.arrivalTime} · {activeFlight.passengers}{' '}
                {activeFlight.passengers === 1 ? 'Traveler' : 'Travelers'} · {activeFlight.cabinClass}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="font-mono-tabular text-xl font-bold text-slate-900">
                रू {activeFlight.grandTotalNpr.toLocaleString('en-NP')}
              </div>
              <div className="font-mono-tabular text-xs text-slate-500">
                ≈ USD ${activeFlight.grandTotalUsd.toFixed(2)} (taxes included)
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* STEP 1: PASSENGERS */}
          {step === 'passengers' && (
            <form onSubmit={handlePassengerSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                    E-Ticket Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    placeholder="traveler@example.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                  />
                </div>
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Mobile Number (Nepal / Intl)
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    placeholder="+977 9800000000"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Traveler Manifest ({passengers.length})
                </h3>
                {passengers.map((pax, idx) => (
                  <div key={idx} className="p-4 border border-slate-200 rounded-xl space-y-3">
                    <div className="text-xs font-semibold text-slate-500">
                      Traveler {idx + 1}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">
                          Full Legal Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Aarav Gurung"
                          value={pax.fullName}
                          onChange={(e) => {
                            const next = [...passengers];
                            next[idx] = { ...next[idx], fullName: e.target.value };
                            setPassengers(next);
                          }}
                          className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-rose-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">
                          {activeFlight.scope === 'domestic'
                            ? 'Citizenship / Passport No.'
                            : 'Passport Number'}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={activeFlight.scope === 'domestic' ? '27-01-75-01234' : 'PA1234567'}
                          value={pax.documentNumber}
                          onChange={(e) => {
                            const next = [...passengers];
                            next[idx] = { ...next[idx], documentNumber: e.target.value };
                            setPassengers(next);
                          }}
                          className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-rose-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Nationality</label>
                        <select
                          value={pax.nationality}
                          onChange={(e) => {
                            const next = [...passengers];
                            next[idx] = {
                              ...next[idx],
                              nationality: e.target.value as PassengerDetail['nationality'],
                            };
                            setPassengers(next);
                          }}
                          className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:border-rose-600"
                        >
                          <option value="Nepali">Nepali</option>
                          <option value="Indian">Indian</option>
                          <option value="International">International</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Gender</label>
                        <select
                          value={pax.gender}
                          onChange={(e) => {
                            const next = [...passengers];
                            next[idx] = {
                              ...next[idx],
                              gender: e.target.value as PassengerDetail['gender'],
                            };
                            setPassengers(next);
                          }}
                          className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:border-rose-600"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-[#C81E32] hover:bg-[#A61728] disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Reserving Seats...' : 'Continue to Nepal Payment Gateway'}
              </button>
            </form>
          )}

          {/* STEP 2: ESEWA / KHALTI / FONEPAY PAYMENT */}
          {step === 'payment' && booking && (
            <form onSubmit={handleVerifyPayment} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Reserved PNR: <strong className="font-mono-tabular text-slate-900">{booking.pnr}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  <span>HMAC-SHA256 Signed Session</span>
                </span>
              </div>

              {/* Responsive Payment Gateway Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3" role="radiogroup" aria-label="Select Nepal payment gateway">
                <button
                  type="button"
                  onClick={() => handleMethodChange('esewa')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    paymentMethod === 'esewa'
                      ? 'border-[#60BB46] bg-[#60BB46]/10 ring-2 ring-[#60BB46]/25'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-display font-bold text-sm text-[#3F8D29]">eSewa</div>
                  <div className="text-xs text-slate-600 mt-0.5">Wallet Checkout</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMethodChange('khalti')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    paymentMethod === 'khalti'
                      ? 'border-[#5C2D91] bg-[#5C2D91]/10 ring-2 ring-[#5C2D91]/25'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-display font-bold text-sm text-[#5C2D91]">Khalti</div>
                  <div className="text-xs text-slate-600 mt-0.5">Mobile &amp; MPIN</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMethodChange('fonepay')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    paymentMethod === 'fonepay'
                      ? 'border-[#D9232E] bg-[#D9232E]/10 ring-2 ring-[#D9232E]/25'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-display font-bold text-sm text-[#D9232E]">Fonepay</div>
                  <div className="text-xs text-slate-600 mt-0.5">Dynamic QR</div>
                </button>
              </div>

              {/* Active Gateway Portal */}
              {gatewaySession && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  {/* Gateway Brand Banner */}
                  <div
                    className={`px-4 sm:px-5 py-3.5 text-white flex items-center justify-between gap-2 ${
                      paymentMethod === 'esewa'
                        ? 'bg-[#60BB46]'
                        : paymentMethod === 'khalti'
                          ? 'bg-[#5C2D91]'
                          : 'bg-[#D9232E]'
                    }`}
                  >
                    <div className="font-display font-bold text-sm truncate">
                      {paymentMethod === 'esewa' && 'eSewa Merchant Gateway'}
                      {paymentMethod === 'khalti' && 'Khalti Digital Wallet'}
                      {paymentMethod === 'fonepay' && 'Fonepay Dynamic Merchant QR'}
                    </div>
                    <span className="font-mono-tabular text-xs font-medium opacity-95 shrink-0">
                      {gatewaySession.mode === 'live' ? 'Live Merchant' : 'Sandbox Test Mode'}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-3 border-b border-slate-100">
                      <span>Transaction ID</span>
                      <span className="font-mono-tabular text-slate-800 break-all">
                        {gatewaySession.transactionUuid}
                      </span>
                    </div>

                    {paymentMethod === 'fonepay' ? (
                      <div className="flex flex-col items-center text-center py-2 space-y-3">
                        <FonepayQrSvg payload={gatewaySession.qrPayload || gatewaySession.transactionUuid} />
                        <p className="text-xs text-slate-600 max-w-sm">
                          Open any Fonepay-enabled Nepali mobile banking app, scan the merchant QR above for{' '}
                          <strong className="font-mono-tabular text-slate-900">
                            रू {booking.amountNpr.toLocaleString('en-NP')}
                          </strong>
                          , and confirm settlement below.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-xs text-slate-600">
                          {paymentMethod === 'esewa'
                            ? 'Sandbox test credentials pre-filled (9806800001 / MPIN 1122). Enter your eSewa ID and MPIN to authorize.'
                            : 'Sandbox test credentials pre-filled (9800000001 / MPIN 1111). Enter your Khalti mobile and MPIN to authorize.'}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {paymentMethod === 'esewa' ? 'eSewa ID (10-digit Mobile)' : 'Khalti Mobile Number'}
                            </label>
                            <input
                              type="text"
                              required
                              value={walletIdentifier}
                              onChange={(e) => setWalletIdentifier(e.target.value)}
                              className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              MPIN / Verification Code
                            </label>
                            <input
                              type="password"
                              required
                              value={otpOrPin}
                              onChange={(e) => setOtpOrPin(e.target.value)}
                              className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-slate-900"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className={`w-full h-11 text-white font-semibold text-sm rounded-lg transition-opacity disabled:opacity-60 cursor-pointer ${
                        paymentMethod === 'esewa'
                          ? 'bg-[#60BB46] hover:bg-[#51A439]'
                          : paymentMethod === 'khalti'
                            ? 'bg-[#5C2D91] hover:bg-[#4B2279]'
                            : 'bg-[#D9232E] hover:bg-[#B81C26]'
                      }`}
                    >
                      {submitting
                        ? 'Verifying Payment...'
                        : paymentMethod === 'fonepay'
                          ? `Confirm Fonepay Payment (रू ${booking.amountNpr.toLocaleString('en-NP')})`
                          : `Pay रू ${booking.amountNpr.toLocaleString('en-NP')} via ${paymentMethod === 'esewa' ? 'eSewa' : 'Khalti'}`}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

          {/* STEP 3: CONFIRMED E-TICKET */}
          {step === 'confirmed' && booking && (
            <div className="space-y-5">
              <div className="p-4 sm:p-5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-bold text-emerald-950">
                    Booking Confirmed — E-Ticket Issued
                  </h3>
                  <p className="text-sm text-emerald-800 mt-0.5">
                    Issued by Smart Fly Travel and Tours Pvt. Ltd. Receipt{' '}
                    <span className="font-mono-tabular font-semibold">{booking.paymentRef}</span> settled via{' '}
                    <span className="uppercase font-semibold">{booking.paymentMethod}</span>.
                  </p>
                </div>
              </div>

              {/* Printable Boarding Summary */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="px-4 sm:px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <SmartFlyLogo customLogoUrl={customLogoUrl} inverted className="mb-1" />
                    <div className="text-xs text-slate-300">
                      Smart Fly Travel and Tours Pvt. Ltd. · {booking.flight.airline} {booking.flight.flightNumber}
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-xs text-slate-400">PNR Reference</div>
                    <div className="font-mono-tabular text-xl font-bold tracking-wider text-rose-300">
                      {booking.pnr}
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-5">
                  <div className="grid grid-cols-3 gap-2 sm:gap-4 items-center pb-4 border-b border-slate-100">
                    <div>
                      <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-900">
                        {booking.flight.from}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{booking.flight.fromCity}</div>
                      <div className="font-mono-tabular text-sm font-semibold text-slate-800 mt-1">
                        {booking.flight.departureTime}
                      </div>
                    </div>
                    <div className="text-center text-[11px] sm:text-xs text-slate-500 font-mono-tabular">
                      <div>{booking.flight.departureDate}</div>
                      <div className="my-1 h-px bg-slate-200" />
                      <div className="truncate">{booking.flight.aircraft}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-slate-900">
                        {booking.flight.to}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{booking.flight.toCity}</div>
                      <div className="font-mono-tabular text-sm font-semibold text-slate-800 mt-1">
                        {booking.flight.arrivalTime}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-2">Passengers</div>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {booking.passengers.map((p, idx) => (
                        <div key={idx} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-medium text-slate-900">{p.fullName}</span>
                          <span className="font-mono-tabular text-xs text-slate-500">
                            {p.nationality} · {p.documentNumber}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Total Paid ({booking.paymentMethod?.toUpperCase()})</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      रू {booking.amountNpr.toLocaleString('en-NP')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 h-11 border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print E-Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
