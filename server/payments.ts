import crypto from 'node:crypto';
import type { PaymentMethod } from '../src/types/travel.ts';

const EPHEMERAL_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(method: PaymentMethod): string {
  if (method === 'esewa' && process.env.ESEWA_SECRET_KEY) return process.env.ESEWA_SECRET_KEY;
  if (method === 'khalti' && process.env.KHALTI_SECRET_KEY) return process.env.KHALTI_SECRET_KEY;
  if (method === 'fonepay' && process.env.FONEPAY_SECRET_KEY) return process.env.FONEPAY_SECRET_KEY;
  return EPHEMERAL_SIGNING_SECRET;
}

export function isLiveGatewayConfigured(method: PaymentMethod): boolean {
  if (method === 'esewa') return Boolean(process.env.ESEWA_MERCHANT_CODE && process.env.ESEWA_SECRET_KEY);
  if (method === 'khalti') return Boolean(process.env.KHALTI_SECRET_KEY);
  if (method === 'fonepay') return Boolean(process.env.FONEPAY_MERCHANT_CODE && process.env.FONEPAY_SECRET_KEY);
  return false;
}

export interface GatewaySession {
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

export function createGatewaySession(
  method: PaymentMethod,
  pnr: string,
  amountNpr: number
): GatewaySession {
  const mode: 'sandbox' | 'live' = isLiveGatewayConfigured(method) ? 'live' : 'sandbox';
  const transactionUuid = `${method.toUpperCase()}-${pnr}-${Date.now()}`;
  const secret = getSigningSecret(method);
  const merchantCode =
    method === 'esewa'
      ? process.env.ESEWA_MERCHANT_CODE || 'EPAYTEST_YATRA'
      : method === 'fonepay'
        ? process.env.FONEPAY_MERCHANT_CODE || 'YATRA_FP_NP'
        : 'YATRA_KHALTI_NP';

  const message = `total_amount=${amountNpr},transaction_uuid=${transactionUuid},product_code=${merchantCode},pnr=${pnr}`;
  const signature = crypto.createHmac('sha256', secret).update(message).digest('base64');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  if (method === 'fonepay') {
    const prn = `FP${pnr}${String(Date.now()).slice(-6)}`;
    const qrPayload = `fonepay://pay?prn=${prn}&merchant=${merchantCode}&amt=${amountNpr}&curr=NPR&remarks=${pnr}`;
    return {
      method,
      mode,
      transactionUuid,
      merchantCode,
      amountNpr,
      signature,
      qrPayload,
      expiresAt,
    };
  }

  if (method === 'khalti') {
    const pidx = `kh_${crypto.createHash('sha256').update(transactionUuid).digest('hex').slice(0, 18)}`;
    return {
      method,
      mode,
      transactionUuid,
      merchantCode,
      amountNpr,
      signature,
      pidx,
      expiresAt,
    };
  }

  return {
    method,
    mode,
    transactionUuid,
    merchantCode,
    amountNpr,
    signature,
    expiresAt,
  };
}

export function verifyGatewaySignature(params: {
  method: PaymentMethod;
  pnr: string;
  amountNpr: number;
  transactionUuid: string;
  merchantCode: string;
  signature: string;
}): boolean {
  const secret = getSigningSecret(params.method);
  const message = `total_amount=${params.amountNpr},transaction_uuid=${params.transactionUuid},product_code=${params.merchantCode},pnr=${params.pnr}`;
  const expected = crypto.createHmac('sha256', secret).update(message).digest('base64');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(params.signature || '', 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
