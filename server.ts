import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { AIRPORTS, FLIGHT_SCHEDULES, buildFlightQuote, searchFlights } from './server/flights.ts';
import {
  findBookingByPnr,
  generatePnr,
  readBookings,
  readBrandingLogo,
  saveBooking,
  saveBrandingLogo,
} from './server/store.ts';
import { createGatewaySession, verifyGatewaySignature } from './server/payments.ts';
import type { BookingRecord, CabinClass, FlightScope, PassengerDetail, PaymentMethod } from './src/types/travel.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s()-]/g, '');
  return /^\+?\d{7,15}$/.test(cleaned);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Branding Logo Endpoints (custom company logo upload)
  app.get('/api/branding', (_req, res) => {
    res.json({
      companyName: 'Smart Fly Travel and Tours Pvt. Ltd.',
      brandName: 'Smart Fly',
      logoDataUrl: readBrandingLogo(),
    });
  });

  app.post('/api/branding/logo', (req, res) => {
    const logoDataUrl = typeof req.body?.logoDataUrl === 'string' ? req.body.logoDataUrl.trim() : '';
    if (!logoDataUrl) {
      saveBrandingLogo(null);
      res.json({ logoDataUrl: null });
      return;
    }

    const isSafeRaster = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(logoDataUrl);
    if (!isSafeRaster || logoDataUrl.length > 1_600_000) {
      res.status(400).json({
        error: 'Please upload a valid PNG, JPG, or WebP logo under 1 MB.',
      });
      return;
    }

    saveBrandingLogo(logoDataUrl);
    res.json({ logoDataUrl });
  });

  // Airports metadata
  app.get('/api/airports', (_req, res) => {
    res.json({ airports: AIRPORTS });
  });

  // Search flights (Domestic & International)
  app.get('/api/flights', (req, res) => {
    const scopeRaw = String(req.query.scope || 'all');
    const scope: FlightScope | 'all' =
      scopeRaw === 'domestic' || scopeRaw === 'international' ? scopeRaw : 'all';
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    const date = String(req.query.date || '');
    const passengers = Number(req.query.passengers || 1);
    const cabinClass: CabinClass = req.query.cabinClass === 'Business' ? 'Business' : 'Economy';
    const sort = String(req.query.sort || 'price_asc');

    const flights = searchFlights({
      scope,
      from,
      to,
      date,
      passengers,
      cabinClass,
      sort,
    });

    res.json({ flights, count: flights.length });
  });

  // Initiate booking and compute server-authoritative pricing
  app.post('/api/bookings/initiate', (req, res) => {
    const {
      flightId,
      departureDate,
      cabinClass,
      contactEmail,
      contactPhone,
      passengers,
    } = req.body || {};

    const schedule = FLIGHT_SCHEDULES.find((f) => f.id === String(flightId || ''));
    if (!schedule) {
      res.status(404).json({ error: 'Selected flight schedule was not found.' });
      return;
    }

    if (!departureDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(departureDate))) {
      res.status(400).json({ error: 'Please select a valid departure date (YYYY-MM-DD).' });
      return;
    }

    if (!contactEmail || !isValidEmail(String(contactEmail))) {
      res.status(400).json({ error: 'Please enter a valid contact email address.' });
      return;
    }

    if (!contactPhone || !isValidPhone(String(contactPhone))) {
      res.status(400).json({ error: 'Please enter a valid mobile number (e.g., +977 98XXXXXXXX).' });
      return;
    }

    if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > 9) {
      res.status(400).json({ error: 'Passenger list must include between 1 and 9 travelers.' });
      return;
    }

    if (passengers.length > schedule.seatsAvailable) {
      res.status(400).json({ error: `Only ${schedule.seatsAvailable} seats remain on ${schedule.flightNumber}.` });
      return;
    }

    const sanitizedPassengers: PassengerDetail[] = [];
    for (const p of passengers) {
      const fullName = String(p?.fullName || '').trim();
      const documentNumber = String(p?.documentNumber || '').trim();
      const nationality =
        p?.nationality === 'Indian' || p?.nationality === 'International' ? p.nationality : 'Nepali';
      const gender = p?.gender === 'Female' || p?.gender === 'Other' ? p.gender : 'Male';

      if (fullName.length < 2 || documentNumber.length < 4) {
        res.status(400).json({
          error: 'Each traveler requires a full name and valid citizenship or passport number.',
        });
        return;
      }
      sanitizedPassengers.push({ fullName, nationality, documentNumber, gender });
    }

    const chosenCabin: CabinClass = cabinClass === 'Business' ? 'Business' : 'Economy';
    const quote = buildFlightQuote(
      schedule,
      String(departureDate),
      sanitizedPassengers.length,
      chosenCabin
    );

    const pnr = generatePnr();
    const record: BookingRecord = {
      pnr,
      status: 'PENDING_PAYMENT',
      createdAt: new Date().toISOString(),
      flight: quote,
      contactEmail: String(contactEmail).trim(),
      contactPhone: String(contactPhone).trim(),
      passengers: sanitizedPassengers,
      amountNpr: quote.grandTotalNpr,
      amountUsd: quote.grandTotalUsd,
    };

    saveBooking(record);
    res.status(201).json({ booking: record });
  });

  // Initiate Nepal payment gateway session (eSewa / Khalti / Fonepay)
  app.post('/api/payments/initiate', (req, res) => {
    const { pnr, method } = req.body || {};
    const normalizedMethod: PaymentMethod | null =
      method === 'esewa' || method === 'khalti' || method === 'fonepay' ? method : null;

    if (!normalizedMethod) {
      res.status(400).json({ error: 'Unsupported payment method. Choose eSewa, Khalti, or Fonepay.' });
      return;
    }

    const booking = findBookingByPnr(String(pnr || ''));
    if (!booking) {
      res.status(404).json({ error: 'Booking PNR not found.' });
      return;
    }
    if (booking.status === 'CONFIRMED') {
      res.status(400).json({ error: 'This booking is already paid and confirmed.' });
      return;
    }
    if (booking.status === 'CANCELLED') {
      res.status(400).json({ error: 'Cancelled bookings cannot be paid.' });
      return;
    }

    const session = createGatewaySession(normalizedMethod, booking.pnr, booking.amountNpr);
    res.json({ session });
  });

  // Verify and confirm Nepal payment gateway transaction
  app.post('/api/payments/verify', (req, res) => {
    const { pnr, method, transactionUuid, merchantCode, signature, walletIdentifier, otpOrPin } =
      req.body || {};

    const normalizedMethod: PaymentMethod | null =
      method === 'esewa' || method === 'khalti' || method === 'fonepay' ? method : null;
    if (!normalizedMethod) {
      res.status(400).json({ error: 'Invalid payment method.' });
      return;
    }

    const booking = findBookingByPnr(String(pnr || ''));
    if (!booking) {
      res.status(404).json({ error: 'Booking PNR not found.' });
      return;
    }
    if (booking.status === 'CANCELLED') {
      res.status(400).json({ error: 'Cannot confirm payment for a cancelled booking.' });
      return;
    }

    const validSignature = verifyGatewaySignature({
      method: normalizedMethod,
      pnr: booking.pnr,
      amountNpr: booking.amountNpr,
      transactionUuid: String(transactionUuid || ''),
      merchantCode: String(merchantCode || ''),
      signature: String(signature || ''),
    });

    if (!validSignature) {
      res.status(403).json({ error: 'Payment signature verification failed.' });
      return;
    }

    if (normalizedMethod === 'esewa' || normalizedMethod === 'khalti') {
      const idStr = String(walletIdentifier || '').trim();
      const pinStr = String(otpOrPin || '').trim();
      if (!/^\d{10}$/.test(idStr.replace(/\D/g, ''))) {
        res.status(400).json({ error: 'Enter a valid 10-digit eSewa / Khalti registered mobile number.' });
        return;
      }
      if (pinStr.length < 4) {
        res.status(400).json({ error: 'Enter a valid 4–6 digit MPIN / verification code.' });
        return;
      }
    }

    const prefix = normalizedMethod === 'esewa' ? 'ESW' : normalizedMethod === 'khalti' ? 'KHL' : 'FPY';
    const paymentRef = `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const updated: BookingRecord = {
      ...booking,
      status: 'CONFIRMED',
      confirmedAt: new Date().toISOString(),
      paymentMethod: normalizedMethod,
      paymentRef,
      gatewayMode: process.env[`${normalizedMethod.toUpperCase()}_SECRET_KEY`] ? 'live' : 'sandbox',
    };

    saveBooking(updated);
    res.json({ booking: updated });
  });

  // Lookup / List bookings
  app.get('/api/bookings', (req, res) => {
    const pnrQuery = String(req.query.pnr || '').trim().toUpperCase();
    const emailQuery = String(req.query.email || '').trim().toLowerCase();
    const all = readBookings();

    if (pnrQuery) {
      const match = all.filter(
        (b) => b.pnr === pnrQuery && (!emailQuery || b.contactEmail.toLowerCase() === emailQuery)
      );
      res.json({ bookings: match });
      return;
    }

    res.json({ bookings: all.slice(0, 12) });
  });

  // Cancel booking
  app.post('/api/bookings/:pnr/cancel', (req, res) => {
    const booking = findBookingByPnr(req.params.pnr);
    if (!booking) {
      res.status(404).json({ error: 'Booking PNR not found.' });
      return;
    }
    if (booking.status === 'CANCELLED') {
      res.status(400).json({ error: 'Booking is already cancelled.' });
      return;
    }
    const updated: BookingRecord = {
      ...booking,
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    };
    saveBooking(updated);
    res.json({ booking: updated });
  });

  // AI Travel Concierge endpoint powered by @google/genai
  app.post('/api/chat', async (req, res) => {
    const { message, history } = req.body || {};
    const userMessage = String(message || '').trim();
    if (!userMessage) {
      res.status(400).json({ error: 'Please enter a travel question.' });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'AI Travel Concierge requires GEMINI_API_KEY in the server environment. Configure it in Settings > Secrets.',
      });
      return;
    }

    try {
      const routeSummary = FLIGHT_SCHEDULES.map(
        (f) =>
          `${f.flightNumber} (${f.airline}, ${f.scope}): ${f.fromCity} (${f.from}) -> ${f.toCity} (${f.to}) at ${f.departureTime} (${f.durationMinutes}m, NPR ${f.baseFareNpr + f.airportTaxNpr})`
      ).join('\n');

      const systemInstruction = `You are Smart Fly's knowledgeable travel concierge for Smart Fly Travel and Tours Pvt. Ltd. based in Kathmandu, Nepal.
Smart Fly specializes in high-volume ticketing to Lhasa (LXA, Tibet/China) alongside Nepal domestic flights (Pokhara, Lukla, Bhairahawa, Biratnagar, Janakpur, Nepalgunj, Jomsom, Bhadrapur) and international routes from Kathmandu (Lhasa, New Delhi, Doha, Dubai, Bangkok, Kuala Lumpur, Singapore, Tokyo, London).
Always provide practical, concise, accurate guidance on:
- Kathmandu to Lhasa (LXA) trans-Himalayan flights (~1h 25m, left-side window seats pass right past Mt. Everest on outbound KTM->LXA, plus China Visa / Tibet Travel Permit reminder).
- Best departure windows (Lukla flights operate best 06:15–08:30 before afternoon winds).
- Baggage rules (10kg checked on STOL Lukla vs 20–25kg domestic ATR/CRJ vs 30–40kg international including Lhasa).
- Available live schedules in Smart Fly's catalog:\n${routeSummary}

Keep answers warm, crisp, and under 140 words. When relevant, return 1–3 clickable flight route suggestions using exact airport codes from our catalog.`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h) => `${h.role === 'user' ? 'Traveler' : 'Concierge'}: ${String(h.content || '')}`)
            .join('\n')
        : '';

      const prompt = recentHistory
        ? `Conversation so far:\n${recentHistory}\n\nTraveler: ${userMessage}`
        : userMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Helpful, concise travel advisor response.',
              },
              suggestions: {
                type: Type.ARRAY,
                description: 'Optional 0-3 quick flight search suggestions matching our catalog.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    scope: { type: Type.STRING },
                    from: { type: Type.STRING },
                    to: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['reply'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        suggestions?: Array<{ label: string; scope: string; from: string; to: string }>;
      };

      const validCodes = new Set(AIRPORTS.map((a) => a.code));
      const cleanSuggestions = (parsed.suggestions || [])
        .filter(
          (s) =>
            s &&
            validCodes.has(String(s.from || '').toUpperCase()) &&
            validCodes.has(String(s.to || '').toUpperCase())
        )
        .slice(0, 3)
        .map((s) => ({
          label: String(s.label || `${s.from} to ${s.to}`),
          scope: (s.scope === 'international' ? 'international' : 'domestic') as FlightScope,
          from: String(s.from).toUpperCase(),
          to: String(s.to).toUpperCase(),
        }));

      res.json({
        reply: parsed.reply || 'How can I help with your Nepal domestic or international flight?',
        suggestions: cleanSuggestions,
      });
    } catch (error) {
      console.error('Gemini chat error:', error);
      const errMsg = error instanceof Error ? error.message : 'Unable to reach AI Travel Concierge.';
      res.status(502).json({ error: errMsg });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YatraAir Nepal server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
