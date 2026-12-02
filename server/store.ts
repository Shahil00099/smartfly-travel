import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { BookingRecord } from '../src/types/travel.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const BRANDING_FILE = path.join(DATA_DIR, 'branding.json');

function ensureStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BOOKINGS_FILE)) {
    fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf8');
  }
}

export function readBookings(): BookingRecord[] {
  ensureStore();
  try {
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeBookings(bookings: BookingRecord[]): void {
  ensureStore();
  const tmpFile = `${BOOKINGS_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(bookings, null, 2), 'utf8');
  fs.renameSync(tmpFile, BOOKINGS_FILE);
}

export function findBookingByPnr(pnr: string): BookingRecord | undefined {
  const normalized = pnr.trim().toUpperCase();
  return readBookings().find((b) => b.pnr === normalized);
}

export function saveBooking(record: BookingRecord): BookingRecord {
  const bookings = readBookings();
  const idx = bookings.findIndex((b) => b.pnr === record.pnr);
  if (idx >= 0) {
    bookings[idx] = record;
  } else {
    bookings.unshift(record);
  }
  writeBookings(bookings);
  return record;
}

export function generatePnr(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existing = new Set(readBookings().map((b) => b.pnr));
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = 'SF';
    for (let i = 0; i < 4; i++) {
      code += alphabet[crypto.randomInt(0, alphabet.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `SF${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

export function readBrandingLogo(): string | null {
  ensureStore();
  try {
    if (!fs.existsSync(BRANDING_FILE)) return null;
    const raw = fs.readFileSync(BRANDING_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return typeof parsed?.logoDataUrl === 'string' ? parsed.logoDataUrl : null;
  } catch {
    return null;
  }
}

export function saveBrandingLogo(logoDataUrl: string | null): void {
  ensureStore();
  const tmpFile = `${BRANDING_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify({ logoDataUrl }, null, 2), 'utf8');
  fs.renameSync(tmpFile, BRANDING_FILE);
}
