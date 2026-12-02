import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, RotateCcw, Upload, X } from 'lucide-react';
import type { Airport, BookingRecord, ChatSuggestion, FlightQuote, FlightScope } from './types/travel.ts';
import { FlightSearchHero, type SearchFilters } from './components/FlightSearchHero.tsx';
import { FlightResults } from './components/FlightResults.tsx';
import { CheckoutDrawer } from './components/CheckoutDrawer.tsx';
import { BookingsSection } from './components/BookingsSection.tsx';
import { AiConciergeDrawer } from './components/AiConciergeDrawer.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { SmartFlyLogo } from './components/SmartFlyLogo.tsx';

interface DestinationCard {
  city: string;
  code: string;
  from: string;
  scope: FlightScope;
  tagline: string;
  fareFromNpr: number;
  image: string;
  alt: string;
}

const FEATURED_DESTINATIONS: DestinationCard[] = [
  {
    city: 'Lhasa',
    code: 'LXA',
    from: 'KTM',
    scope: 'international',
    tagline: '1h 25m Trans-Himalayan · Smart Fly High-Volume Corridor',
    fareFromNpr: 45200,
    image: '/src/assets/images/dest_lhasa_potala_1796203166641.jpg',
    alt: 'Potala Palace in Lhasa Tibet surrounded by snow-capped Himalayan peaks',
  },
  {
    city: 'Pokhara',
    code: 'PKR',
    from: 'KTM',
    scope: 'domestic',
    tagline: '25m Domestic · Annapurna & Phewa Lake Gateway',
    fareFromNpr: 4800,
    image: '/src/assets/images/dest_pokhara_phewa_1796115493555.jpg',
    alt: 'Phewa Lake in Pokhara Nepal with wooden boats and Machhapuchhre mountain reflection',
  },
  {
    city: 'Lukla',
    code: 'LUA',
    from: 'KTM',
    scope: 'domestic',
    tagline: '35m STOL · Everest Base Camp Trailhead',
    fareFromNpr: 22200,
    image: '/src/assets/images/dest_lukla_everest_1796115494244.jpg',
    alt: 'Lukla valley and mountain airstrip in the Everest region of Nepal',
  },
  {
    city: 'Kathmandu',
    code: 'KTM',
    from: 'LXA',
    scope: 'international',
    tagline: 'Tribhuvan Hub · Lhasa & Domestic Return Sector',
    fareFromNpr: 48600,
    image: '/src/assets/images/dest_kathmandu_boudha_1796115494577.jpg',
    alt: 'Boudhanath Stupa in Kathmandu Nepal at golden hour with prayer flags',
  },
  {
    city: 'Doha',
    code: 'DOH',
    from: 'KTM',
    scope: 'international',
    tagline: '5h 15m Direct · Middle East & Global Transit',
    fareFromNpr: 53300,
    image: '/src/assets/images/dest_doha_skyline_1796115494507.jpg',
    alt: 'Doha waterfront skyline at twilight reflecting over calm waters',
  },
  {
    city: 'Bangkok',
    code: 'BKK',
    from: 'KTM',
    scope: 'international',
    tagline: '3h 20m Direct · Southeast Asia Leisure & Business',
    fareFromNpr: 36400,
    image: '/src/assets/images/dest_bangkok_temple_1796115495783.jpg',
    alt: 'Wat Arun riverside temple illuminated at dusk in Bangkok',
  },
];

function getDefaultDepartureDate(): string {
  const d = new Date(Date.now() + 86400000 * 3);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [filters, setFilters] = useState<SearchFilters>({
    scope: 'all',
    from: '',
    to: '',
    date: getDefaultDepartureDate(),
    passengers: 1,
    cabinClass: 'Economy',
  });
  const [sort, setSort] = useState('price_asc');
  const [currency, setCurrency] = useState<'NPR' | 'USD'>('NPR');

  const [flights, setFlights] = useState<FlightQuote[]>([]);
  const [loadingFlights, setLoadingFlights] = useState(true);
  const [flightsError, setFlightsError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<FlightQuote | null>(null);
  const [activeBooking, setActiveBooking] = useState<BookingRecord | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const fetchBranding = useCallback(async () => {
    try {
      const res = await fetch('/api/branding');
      const data = await res.json();
      if (res.ok) {
        setCustomLogoUrl(data.logoDataUrl || null);
      }
    } catch {
      // Fall back cleanly to built-in Smart Fly SVG mark
    }
  }, []);

  const fetchAirports = useCallback(async () => {
    try {
      const res = await fetch('/api/airports');
      const data = await res.json();
      if (res.ok && Array.isArray(data.airports)) {
        setAirports(data.airports);
      }
    } catch {
      // Non-blocking fallback handled gracefully by select options
    }
  }, []);

  const fetchFlights = useCallback(
    async (overrideFilters?: SearchFilters, overrideSort?: string) => {
      const active = overrideFilters || filters;
      const activeSort = overrideSort || sort;
      setLoadingFlights(true);
      setFlightsError(null);

      try {
        const params = new URLSearchParams({
          scope: active.scope,
          from: active.from,
          to: active.to,
          date: active.date,
          passengers: String(active.passengers),
          cabinClass: active.cabinClass,
          sort: activeSort,
        });
        const res = await fetch(`/api/flights?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load flight schedules.');
        }
        setFlights(data.flights || []);
      } catch (err) {
        setFlightsError(err instanceof Error ? err.message : 'Unable to fetch flights.');
      } finally {
        setLoadingFlights(false);
      }
    },
    [filters, sort]
  );

  const fetchBookings = useCallback(async (pnr?: string) => {
    try {
      const query = pnr ? `?pnr=${encodeURIComponent(pnr)}` : '';
      const res = await fetch(`/api/bookings${query}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.bookings)) {
        setBookings(data.bookings);
      }
    } catch {
      // Ignore transient load error
    }
  }, []);

  useEffect(() => {
    fetchBranding();
    fetchAirports();
    fetchFlights();
    fetchBookings();
  }, [fetchBranding, fetchAirports, fetchFlights, fetchBookings]);

  const handleApplyRoute = (nextScope: FlightScope, from: string, to: string) => {
    const updated: SearchFilters = {
      ...filters,
      scope: nextScope,
      from,
      to,
    };
    setFilters(updated);
    fetchFlights(updated, sort);
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleApplyChatSuggestion = (suggestion: ChatSuggestion) => {
    handleApplyRoute(suggestion.scope, suggestion.from, suggestion.to);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setLogoStatus('Please choose a PNG, JPG, or WebP logo file.');
      return;
    }
    if (file.size > 1_000_000) {
      setLogoStatus('Logo file must be under 1 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      try {
        const res = await fetch('/api/branding/logo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ logoDataUrl: dataUrl }),
        });
        const data = await res.json();
        if (!res.ok) {
          setLogoStatus(data.error || 'Could not save logo.');
          return;
        }
        setCustomLogoUrl(data.logoDataUrl || null);
        setLogoStatus('Company logo updated on header & e-tickets.');
      } catch {
        setLogoStatus('Unable to upload logo right now.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetLogo = async () => {
    try {
      await fetch('/api/branding/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoDataUrl: '' }),
      });
      setCustomLogoUrl(null);
      setLogoStatus('Reverted to Smart Fly emblem.');
    } catch {
      setLogoStatus('Unable to reset logo.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a href="#flights" className="whitespace-nowrap shrink-0">
            <SmartFlyLogo customLogoUrl={customLogoUrl} />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#flights"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Flights
            </a>
            <a
              href="#destinations"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Destinations
            </a>
            <a
              href="#bookings"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              My Bookings
            </a>
            <a
              href="#guide"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Travel Guide
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="h-10 px-3.5 sm:px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Travel AI
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
          >
            {[
              { href: '#flights', label: 'Flights' },
              { href: '#destinations', label: 'Lhasa & Destinations' },
              { href: '#bookings', label: 'My Bookings' },
              { href: '#guide', label: 'Travel Guide' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="h-11 px-3 flex items-center text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <FlightSearchHero
          airports={airports}
          filters={filters}
          onChangeFilters={(next) => {
            setFilters(next);
            fetchFlights(next, sort);
          }}
          onSearch={() => {
            fetchFlights(filters, sort);
            document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <FlightResults
          flights={flights}
          loading={loadingFlights}
          error={flightsError}
          currency={currency}
          sort={sort}
          onChangeCurrency={setCurrency}
          onChangeSort={(nextSort) => {
            setSort(nextSort);
            fetchFlights(filters, nextSort);
          }}
          onSelectFlight={(flight) => {
            setActiveBooking(null);
            setSelectedFlight(flight);
          }}
          onResetFilters={() => {
            const reset: SearchFilters = {
              ...filters,
              scope: 'all',
              from: '',
              to: '',
            };
            setFilters(reset);
            fetchFlights(reset, sort);
          }}
        />

        {/* Featured Lhasa, Domestic & International Corridors */}
        <section id="destinations" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-14 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Lhasa, Nepal &amp; International Corridors
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Smart Fly specializes in Kathmandu–Lhasa (LXA) ticketing alongside domestic and global routes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {FEATURED_DESTINATIONS.map((dest) => (
              <button
                key={dest.code}
                type="button"
                onClick={() => handleApplyRoute(dest.scope, dest.from, dest.code)}
                className="group text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <ResilientImage
                    src={dest.image}
                    alt={dest.alt}
                    fallbackTitle={dest.city}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 font-medium">
                      {dest.scope === 'domestic' ? 'Domestic Nepal' : 'International'} · {dest.from} → {dest.code}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-1 flex items-center justify-between">
                      <span>{dest.city}</span>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#C81E32] transition-colors" />
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{dest.tagline}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
                    <span className="text-xs text-slate-500">Fares from</span>
                    <span className="font-mono-tabular font-bold text-slate-900">
                      रू {dest.fareFromNpr.toLocaleString('en-NP')}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <BookingsSection
          bookings={bookings}
          onOpenBooking={(booking) => {
            setSelectedFlight(null);
            setActiveBooking(booking);
          }}
          onRefreshBookings={fetchBookings}
        />

        {/* Editorial Nepal & Lhasa Travel Guide */}
        <section id="guide" className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-14 border-t border-slate-200">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Smart Fly Operational Guide
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Lhasa trans-Himalayan ticketing, domestic STOL weather windows, and instant NPR settlement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-2">
            <div className="space-y-2 border-t border-slate-200 pt-5">
              <h3 className="font-display text-base font-bold text-slate-900">
                01. Kathmandu–Lhasa (LXA) Desk
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Smart Fly issues high-volume individual and group tickets on KTM–LXA flights (85m trans-Himalayan crossing). Choose left-side window seats leaving Kathmandu for clear Mount Everest views and carry your Tibet Travel Permit alongside your visa.
              </p>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-5">
              <h3 className="font-display text-base font-bold text-slate-900">
                02. Mountain &amp; STOL Windows
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Lukla (LUA) and Jomsom (JMO) STOL flights depart best between 06:15 and 08:30 with 10–15kg checked luggage, while domestic ATR-72 and CRJ-700 trunk sectors allow 20–25kg.
              </p>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-5">
              <h3 className="font-display text-base font-bold text-slate-900">
                03. eSewa, Khalti &amp; Fonepay
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Lock seats in Nepali Rupees (NPR) with transparent USD equivalents and HMAC-signed transaction sessions for eSewa, Khalti, and Fonepay QR checkout.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer with Custom Company Logo Upload */}
      <footer className="bg-white border-t border-slate-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <SmartFlyLogo customLogoUrl={customLogoUrl} />
              <span aria-hidden="true">·</span>
              <span>Smart Fly Travel and Tours Pvt. Ltd. · Kathmandu, Nepal</span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="h-9 px-3 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{customLogoUrl ? 'Replace Company Logo' : 'Upload Your Company Logo'}</span>
              </button>
              {customLogoUrl && (
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="h-9 px-3 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
              {logoStatus && <span className="text-slate-500">{logoStatus}</span>}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} Smart Fly Travel and Tours Pvt. Ltd.</span>
            <div className="flex flex-wrap items-center gap-5">
              <a href="#flights" className="hover:text-slate-900 transition-colors">
                Flights
              </a>
              <a href="#destinations" className="hover:text-slate-900 transition-colors">
                Lhasa &amp; Destinations
              </a>
              <a href="#bookings" className="hover:text-slate-900 transition-colors">
                My Bookings
              </a>
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Travel AI
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Checkout & Payment Gateway Drawer */}
      {(selectedFlight || activeBooking) && (
        <CheckoutDrawer
          flight={selectedFlight}
          existingBooking={activeBooking}
          customLogoUrl={customLogoUrl}
          onClose={() => {
            setSelectedFlight(null);
            setActiveBooking(null);
          }}
          onBookingCompleted={() => {
            fetchBookings();
          }}
        />
      )}

      {/* Gemini Travel Concierge Drawer */}
      <AiConciergeDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onApplySuggestion={handleApplyChatSuggestion}
      />
    </div>
  );
}
