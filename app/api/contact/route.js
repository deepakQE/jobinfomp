import { NextResponse } from 'next/server';
import { z } from 'zod';

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(160),
  message: z.string().trim().min(10).max(2000),
  company: z.string().max(0).optional().or(z.literal('')),
});
const attempts = new Map();

export async function POST(request) {
  const endpoint = process.env.CONTACT_WEBHOOK_URL;
  if (!endpoint?.startsWith('https://')) return NextResponse.json({ message: 'Contact is not configured.' }, { status: 503 });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const recent = attempts.get(ip) || [];
  const active = recent.filter((timestamp) => now - timestamp < 60 * 60 * 1000);
  if (active.length >= 5) return NextResponse.json({ message: 'Too many messages. Please try again later.' }, { status: 429 });
  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ message: 'Invalid form.' }, { status: 400 });
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return NextResponse.json({ message: 'Please check the form and try again.' }, { status: 400 });
  if (parsed.data.company) return NextResponse.json({ message: 'Message received.' });
  attempts.set(ip, [...active, now]);
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data), redirect: 'error', signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (!response?.ok) return NextResponse.json({ message: 'Delivery failed. Please try again later.' }, { status: 502 });
  return NextResponse.json({ message: 'Message submitted.' });
}
