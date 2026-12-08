import { NextResponse } from 'next/server';
import { kbankRatePage, kbankSellingRates } from '@/lib/kbank-exchange.mjs';

export const dynamic = 'force-dynamic';

const json = (body, status = 200) => NextResponse.json(body, {
  status, headers: { 'Cache-Control': 'no-store' }
});

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const from = params.get('from');
  const to = params.get('to');
  if (!/^[A-Z]{3}$/.test(from || '') || !/^[A-Z]{3}$/.test(to || '') || from === to) {
    return json({ error: 'กรุณาเลือกสกุลเงินต้นทางและปลายทาง' }, 400);
  }
  try {
    const response = await fetch(kbankRatePage, {
      cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { Accept: 'text/html' }
    });
    if (!response.ok) throw new Error('KBank HTTP ' + response.status);
    const { rates, publishedLabel } = kbankSellingRates(await response.text());
    if (!rates.has(from) || !rates.has(to)) {
      return json({ error: 'กสิกรไทยไม่มีเรทขายเงินโอนสำหรับคู่นี้ กรุณากรอกเรทเอง' }, 404);
    }
    return json({
      from, to, rate: rates.get(from) / rates.get(to), source: 'kbank-tt-selling',
      fetchedAt: new Date().toISOString(), publishedLabel
    });
  } catch (error) {
    console.warn('KBank exchange rate unavailable:', error.message);
    return json({ error: 'ดึงเรทกสิกรไทยไม่ได้ในขณะนี้ กรุณาลองใหม่หรือกรอกเรทเอง' }, 502);
  }
}
