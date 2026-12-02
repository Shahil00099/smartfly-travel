import { useState } from 'react';
import { FileText, Search, Trash2 } from 'lucide-react';
import type { BookingRecord } from '../types/travel.ts';

interface BookingsSectionProps {
  bookings: BookingRecord[];
  onOpenBooking: (booking: BookingRecord) => void;
  onRefreshBookings: (pnr?: string) => Promise<void>;
}

export function BookingsSection({
  bookings,
  onOpenBooking,
  onRefreshBookings,
}: BookingsSectionProps) {
  const [pnrQuery, setPnrQuery] = useState('');
  const [cancellingPnr, setCancellingPnr] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    await onRefreshBookings(pnrQuery.trim());
  };

  const handleCancel = async (pnr: string) => {
    setCancellingPnr(pnr);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(pnr)}/cancel`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not cancel booking.');
      }
      setActionMessage(`Booking ${pnr} has been cancelled.`);
      await onRefreshBookings(pnrQuery.trim());
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setCancellingPnr(null);
    }
  };

  return (
    <section id="bookings" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-14 border-t border-slate-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            My Bookings &amp; PNR Lookup
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Retrieve your Smart Fly e-ticket, complete pending payment, or manage reservations.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Enter PNR (e.g. SF4K8N)"
              value={pnrQuery}
              onChange={(e) => setPnrQuery(e.target.value.toUpperCase())}
              className="w-full h-11 sm:h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-sm font-mono-tabular text-slate-900 focus:outline-none focus:border-rose-600"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find PNR
            </button>
            {pnrQuery && (
              <button
                type="button"
                onClick={() => {
                  setPnrQuery('');
                  onRefreshBookings('');
                }}
                className="h-11 sm:h-10 px-3 border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 rounded-lg cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {actionMessage && (
        <div className="mb-4 px-4 py-3 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-800">
          {actionMessage}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-slate-800">No bookings recorded yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Select any domestic, Lhasa, or international flight above to create a reservation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookings.map((b) => {
            const statusText =
              b.status === 'CONFIRMED'
                ? 'Confirmed'
                : b.status === 'CANCELLED'
                  ? 'Cancelled'
                  : 'Pending Payment';

            const statusColor =
              b.status === 'CONFIRMED'
                ? 'text-emerald-700'
                : b.status === 'CANCELLED'
                  ? 'text-slate-500'
                  : 'text-amber-700';

            return (
              <div
                key={b.pnr}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span className="font-mono-tabular font-semibold text-slate-900">PNR {b.pnr}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                      {b.paymentMethod && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="uppercase">{b.paymentMethod}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 mt-1">
                      {b.flight.fromCity} ({b.flight.from}) → {b.flight.toCity} ({b.flight.to})
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                      {b.flight.airline} {b.flight.flightNumber} · {b.flight.departureDate} · {b.flight.departureTime}
                    </p>
                  </div>

                  <div className="text-right font-mono-tabular shrink-0">
                    <div className="text-base font-bold text-slate-900">
                      रू {b.amountNpr.toLocaleString('en-NP')}
                    </div>
                    <div className="text-xs text-slate-500">
                      {b.passengers.length} pax
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 truncate max-w-[180px] sm:max-w-[240px]">
                    {b.passengers.map((p) => p.fullName).join(', ')}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {b.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => onOpenBooking(b)}
                        className="h-9 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{b.status === 'CONFIRMED' ? 'View E-Ticket' : 'Complete Payment'}</span>
                      </button>
                    )}
                    {b.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        disabled={cancellingPnr === b.pnr}
                        onClick={() => handleCancel(b.pnr)}
                        aria-label={`Cancel booking ${b.pnr}`}
                        className="w-9 h-9 flex items-center justify-center border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-500 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
