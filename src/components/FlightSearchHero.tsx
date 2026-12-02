import { ArrowLeftRight, Calendar, Plane, Search, Users } from 'lucide-react';
import type { Airport, CabinClass, FlightScope } from '../types/travel.ts';
import { ResilientImage } from './ResilientImage.tsx';

export interface SearchFilters {
  scope: FlightScope | 'all';
  from: string;
  to: string;
  date: string;
  passengers: number;
  cabinClass: CabinClass;
}

interface FlightSearchHeroProps {
  airports: Airport[];
  filters: SearchFilters;
  onChangeFilters: (next: SearchFilters) => void;
  onSearch: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_nepal_himalayas_1796115492889.jpg';

export function FlightSearchHero({
  airports,
  filters,
  onChangeFilters,
  onSearch,
}: FlightSearchHeroProps) {
  const fromAirports = airports;
  const toAirports =
    filters.scope === 'domestic'
      ? airports.filter((a) => a.scope === 'domestic')
      : filters.scope === 'international'
        ? airports.filter((a) => a.scope === 'international' || a.code === 'KTM')
        : airports;

  const handleScopeSwitch = (nextScope: FlightScope | 'all') => {
    if (nextScope === 'domestic') {
      onChangeFilters({
        ...filters,
        scope: 'domestic',
        from: 'KTM',
        to: 'PKR',
      });
    } else if (nextScope === 'international') {
      onChangeFilters({
        ...filters,
        scope: 'international',
        from: 'KTM',
        to: 'LXA',
      });
    } else {
      onChangeFilters({
        ...filters,
        scope: 'all',
        from: '',
        to: '',
      });
    }
  };

  const handleSwap = () => {
    if (!filters.from && !filters.to) return;
    onChangeFilters({
      ...filters,
      from: filters.to,
      to: filters.from,
    });
  };

  return (
    <section id="flights" className="relative bg-slate-900">
      {/* Background Himalayan aerial frame with responsive height so text never collides with search card on mobile */}
      <div className="relative min-h-[340px] sm:min-h-[420px] md:min-h-[460px] w-full flex items-center">
        <ResilientImage
          src={HERO_IMAGE}
          alt="Commercial jet wing gliding above Himalayan mountain peaks en route from Kathmandu"
          fallbackTitle="Smart Fly Travel and Tours Pvt. Ltd."
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/30"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-10 pb-24 sm:pb-28">
          <p className="text-xs sm:text-sm font-medium text-rose-200 tracking-wide mb-2.5">
            Smart Fly Travel and Tours Pvt. Ltd. · Kathmandu, Nepal
          </p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-bold tracking-tight text-white max-w-2xl text-balance leading-[1.1]">
            Fly Nepal, Lhasa &amp; Beyond with Precision.
          </h1>
          <p className="mt-3.5 text-sm sm:text-base md:text-lg text-slate-200 max-w-xl leading-relaxed">
            High-volume Kathmandu–Lhasa (LXA) ticketing, Nepal domestic mountain flights, and global departures with instant NPR checkout.
          </p>
        </div>
      </div>

      {/* Anchored Search Module */}
      <div className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6 -mt-16 sm:-mt-20 pb-8">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-4 sm:p-6">
          {/* Segmented Scope Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div
              className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto"
              role="tablist"
              aria-label="Flight route scope"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filters.scope === 'all'}
                onClick={() => handleScopeSwitch('all')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.scope === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Flights
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filters.scope === 'domestic'}
                onClick={() => handleScopeSwitch('domestic')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.scope === 'domestic'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Domestic
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filters.scope === 'international'}
                onClick={() => handleScopeSwitch('international')}
                className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.scope === 'international'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                International
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500">
              <span>Lhasa Specialist</span>
              <span aria-hidden="true">·</span>
              <span>eSewa</span>
              <span aria-hidden="true">·</span>
              <span>Khalti</span>
              <span aria-hidden="true">·</span>
              <span>Fonepay QR</span>
            </div>
          </div>

          {/* Responsive Search Grid */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearch();
            }}
            className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            {/* From */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="flight-from" className="block text-xs font-medium text-slate-500">
                  From
                </label>
                <button
                  type="button"
                  onClick={handleSwap}
                  className="lg:hidden text-xs font-medium text-[#C81E32] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Swap</span>
                </button>
              </div>
              <div className="relative">
                <Plane className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="flight-from"
                  value={filters.from}
                  onChange={(e) => onChangeFilters({ ...filters, from: e.target.value })}
                  className="w-full h-11 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                >
                  <option value="">All Origins</option>
                  {fromAirports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Desktop Swap Button */}
            <div className="hidden lg:flex lg:col-span-1 justify-center pb-1">
              <button
                type="button"
                onClick={handleSwap}
                title="Swap origin and destination"
                aria-label="Swap origin and destination"
                className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            {/* To */}
            <div className="lg:col-span-3">
              <label htmlFor="flight-to" className="block text-xs font-medium text-slate-500 mb-1.5">
                To
              </label>
              <div className="relative">
                <Plane className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
                <select
                  id="flight-to"
                  value={filters.to}
                  onChange={(e) => onChangeFilters({ ...filters, to: e.target.value })}
                  className="w-full h-11 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                >
                  <option value="">All Destinations</option>
                  {toAirports.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.city} ({a.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Departure Date */}
            <div className="lg:col-span-2">
              <label htmlFor="flight-date" className="block text-xs font-medium text-slate-500 mb-1.5">
                Departure
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="flight-date"
                  type="date"
                  value={filters.date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => onChangeFilters({ ...filters, date: e.target.value })}
                  className="w-full h-11 pl-9 pr-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                />
              </div>
            </div>

            {/* Travelers */}
            <div className="lg:col-span-1">
              <label htmlFor="flight-pax" className="block text-xs font-medium text-slate-500 mb-1.5">
                Travelers
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="flight-pax"
                  value={filters.passengers}
                  onChange={(e) => onChangeFilters({ ...filters, passengers: Number(e.target.value) })}
                  className="w-full h-11 pl-8 pr-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-600/20 focus:border-rose-600"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Button */}
            <div className="sm:col-span-2 lg:col-span-2">
              <button
                type="submit"
                className="w-full h-11 px-5 bg-[#C81E32] hover:bg-[#A61728] text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search Flights</span>
              </button>
            </div>
          </form>

          {/* Cabin & Quick Route Presets */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
              <span className="text-slate-500 font-medium mr-1">Popular:</span>
              {[
                { label: 'KTM → LXA (Lhasa)', scope: 'international' as const, from: 'KTM', to: 'LXA' },
                { label: 'KTM → PKR', scope: 'domestic' as const, from: 'KTM', to: 'PKR' },
                { label: 'KTM → LUA', scope: 'domestic' as const, from: 'KTM', to: 'LUA' },
                { label: 'KTM → DOH', scope: 'international' as const, from: 'KTM', to: 'DOH' },
                { label: 'KTM → BKK', scope: 'international' as const, from: 'KTM', to: 'BKK' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      scope: preset.scope,
                      from: preset.from,
                      to: preset.to,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs font-mono-tabular font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Cabin:</span>
              <button
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    cabinClass: filters.cabinClass === 'Economy' ? 'Business' : 'Economy',
                  })
                }
                className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {filters.cabinClass}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
