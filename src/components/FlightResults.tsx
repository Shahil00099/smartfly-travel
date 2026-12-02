import { ArrowRight, Briefcase, Clock, Luggage } from 'lucide-react';
import type { FlightQuote } from '../types/travel.ts';

interface FlightResultsProps {
  flights: FlightQuote[];
  loading: boolean;
  error: string | null;
  currency: 'NPR' | 'USD';
  sort: string;
  onChangeCurrency: (c: 'NPR' | 'USD') => void;
  onChangeSort: (s: string) => void;
  onSelectFlight: (flight: FlightQuote) => void;
  onResetFilters: () => void;
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function FlightResults({
  flights,
  loading,
  error,
  currency,
  sort,
  onChangeCurrency,
  onChangeSort,
  onSelectFlight,
  onResetFilters,
}: FlightResultsProps) {
  return (
    <section id="results" className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      {/* Results Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Available Departures
          </h2>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {loading ? 'Checking live schedules...' : `${flights.length} flights ready for instant booking`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Currency Switch */}
          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => onChangeCurrency('NPR')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'NPR' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              NPR (रू)
            </button>
            <button
              type="button"
              onClick={() => onChangeCurrency('USD')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === 'USD' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              USD ($)
            </button>
          </div>

          {/* Sort Select */}
          <select
            aria-label="Sort flight results"
            value={sort}
            onChange={(e) => onChangeSort(e.target.value)}
            className="h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
          >
            <option value="price_asc">Lowest Fare</option>
            <option value="departure_asc">Earliest Departure</option>
            <option value="duration_asc">Shortest Duration</option>
          </select>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-6 p-5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-900">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && flights.length === 0 && (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            No matching departures found for this route
          </p>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Try clearing the airport filter or switching between Domestic and International tabs to view all active schedules.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 px-4 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Show All Routes
          </button>
        </div>
      )}

      {/* Flight List */}
      {!loading && !error && flights.length > 0 && (
        <div className="mt-6 space-y-3">
          {flights.map((flight) => {
            const displayPrice =
              currency === 'NPR'
                ? `रू ${flight.grandTotalNpr.toLocaleString('en-NP')}`
                : `$${flight.grandTotalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

            const perPaxDisplay =
              currency === 'NPR'
                ? `रू ${flight.perPassengerNpr.toLocaleString('en-NP')} / traveler`
                : `$${(flight.perPassengerNpr / 134.5).toFixed(2)} / traveler`;

            return (
              <article
                key={flight.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 transition-all duration-150 hover:shadow-sm"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-center">
                  {/* Airline & Flight Identity */}
                  <div className="lg:col-span-3 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-lg bg-slate-900 text-white font-mono-tabular text-xs font-semibold flex items-center justify-center shrink-0">
                      {flight.airlineCode}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                        {flight.airline}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-mono-tabular">{flight.flightNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{flight.scope === 'domestic' ? 'Domestic' : 'International'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Schedule Arc */}
                  <div className="lg:col-span-5 flex items-center justify-between gap-3 sm:gap-4">
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-lg sm:text-xl font-semibold text-slate-900">
                        {flight.departureTime}
                      </div>
                      <div className="text-xs font-medium text-slate-600 truncate">
                        {flight.fromCity} ({flight.from})
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col items-center px-1 sm:px-2 min-w-[92px]">
                      <div className="flex items-center gap-1 text-xs text-slate-500 font-mono-tabular">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{formatDuration(flight.durationMinutes)}</span>
                      </div>
                      <div className="w-full h-px bg-slate-200 my-1.5 relative">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-400 absolute left-0 -top-[2.5px]" />
                        <div className="w-1.5 h-1.5 rounded-full bg-[#C81E32] absolute right-0 -top-[2.5px]" />
                      </div>
                      <div className="text-[11px] sm:text-xs text-slate-500 text-center">
                        {flight.stops === 0 ? 'Non-stop' : `1 stop · ${flight.stopCity}`}
                      </div>
                    </div>

                    <div className="text-right min-w-0">
                      <div className="font-mono-tabular text-lg sm:text-xl font-semibold text-slate-900">
                        {flight.arrivalTime}
                      </div>
                      <div className="text-xs font-medium text-slate-600 truncate">
                        {flight.toCity} ({flight.to})
                      </div>
                    </div>
                  </div>

                  {/* Baggage & Aircraft Metadata (Unboxed Text) */}
                  <div className="lg:col-span-2 text-xs text-slate-600 space-y-1 border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-4">
                    <div className="flex items-center gap-1.5">
                      <Luggage className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {flight.baggageKg}kg checked · {flight.handCarryKg}kg cabin
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{flight.aircraft}</span>
                    </div>
                    <div className="text-slate-500">
                      {flight.mountainViewSide
                        ? `${flight.mountainViewSide} Mountain View`
                        : flight.refundable
                          ? 'Refundable Fare'
                          : 'Standard Fare'}
                    </div>
                  </div>

                  {/* Fare & Book CTA */}
                  <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
                    <div className="lg:text-right">
                      <div className="font-mono-tabular text-lg sm:text-xl font-bold text-slate-900">
                        {displayPrice}
                      </div>
                      <div className="text-xs text-slate-500 font-mono-tabular">
                        {flight.passengers > 1 ? perPaxDisplay : `${flight.cabinClass} · ${flight.seatsAvailable} seats left`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectFlight(flight)}
                      className="h-11 sm:h-10 px-4 bg-[#C81E32] hover:bg-[#A61728] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Select Flight</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
