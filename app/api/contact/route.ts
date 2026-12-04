import { NextResponse } from "next/server";
import { Resend } from "resend";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MAX_LEN = { name: 100, email: 254, topic: 100, message: 5000 } as const;

// Rate limit: at most RATE_MAX requests per IP within RATE_WINDOW_MS.
// The map lives in module memory, so the limit is per serverless instance
// (each cold start or parallel instance has its own counts). Use a shared
// store (KV/Redis) if a global limit is ever needed.
const RATE_MAX = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function rateLimited(ip: string, now: number) {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // keep the map from growing without bound
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

/** Cross-site posts: an Origin header whose host differs from the Host header. */
function crossOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

const optionalString = (value: unknown) => value === undefined || typeof value === "string";

/** Removes CR/LF so the value cannot break the email subject line. */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ");

export async function POST(request: Request) {
  if (crossOrigin(request)) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  if (rateLimited(clientIp(request), Date.now())) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  if (
    !isPlainObject(raw) ||
    !optionalString(raw.name) ||
    !optionalString(raw.email) ||
    !optionalString(raw.message) ||
    !optionalString(raw.topic) ||
    !optionalString(raw.company)
  ) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const payload = raw as {
    name?: string;
    email?: string;
    message?: string;
    company?: string;
    topic?: string;
  };

  if (payload.company?.trim()) {
    return NextResponse.json({ ok: true });
  }

  const name = oneLine(payload.name ?? "").trim();
  const email = (payload.email ?? "").trim();
  const message = (payload.message ?? "").trim();
  const topic = oneLine(payload.topic ?? "").trim();

  if (
    name.length > MAX_LEN.name ||
    email.length > MAX_LEN.email ||
    topic.length > MAX_LEN.topic ||
    message.length > MAX_LEN.message
  ) {
    return NextResponse.json({ ok: false, error: "too_long" }, { status: 400 });
  }
  const allowedTopics = new Set([
    "saas",
    "mobile",
    "game",
    "web",
    "digital",
    "product",
    "other",
  ]);
  const topicLabel = allowedTopics.has(topic) ? topic : "";

  if (!name || !EMAIL_RE.test(email) || message.length < 3) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "not_configured" },
      { status: 503 },
    );
  }

  const to = process.env.CONTACT_EMAIL || "hello@gwolfinteractive.com";
  const from =
    process.env.CONTACT_FROM || "G-Wolf Interactive <noreply@gwolfinteractive.com>";

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: topicLabel
        ? `Yeni iletişim formu [${topicLabel}]: ${name}`
        : `Yeni iletişim formu: ${name}`,
      text: `Ad: ${name}\nE-posta: ${email}\nKonu: ${topicLabel || "—"}\n\n${message}`,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
  }
}
