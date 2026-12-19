import { createHmac, timingSafeEqual } from "node:crypto";
import { put } from "@vercel/blob";

export const config = { api: { bodyParser: false } };

async function readRawBody(req: any): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += part.length;
    if (size > 1024 * 1024) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}

function normalizeEvent(value: unknown, status: unknown): "approved" | "refunded" | "chargeback" | "other" {
  const event = String(value || "").toLowerCase();
  const orderStatus = String(status || "").toLowerCase();
  if (event.includes("chargeback") || orderStatus.includes("chargeback")) return "chargeback";
  if (event.includes("refund") || event.includes("reembolso") || event.includes("reembols") || orderStatus.includes("refunded") || orderStatus.includes("refund")) return "refunded";
  if (event.includes("approved") || event.includes("aprovada") || orderStatus === "paid") return "approved";
  return "other";
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const secret = process.env.KIWIFY_WEBHOOK_TOKEN;
  if (!secret || !process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: "Integração de webhook não configurada." });
  }

  let rawBody: Buffer;
  try {
    rawBody = await readRawBody(req);
  } catch (error) {
    if (error instanceof Error && error.message === "PAYLOAD_TOO_LARGE") {
      return res.status(413).json({ error: "Payload muito grande." });
    }
    return res.status(400).json({ error: "Não foi possível ler a requisição." });
  }

  const requestUrl = new URL(req.url || "/", "https://digitalquintino.vercel.app");
  const received = requestUrl.searchParams.get("signature") || "";
  const expected = createHmac("sha1", secret).update(rawBody).digest("hex");

  if (!/^[a-f0-9]{40}$/i.test(received)) {
    return res.status(401).json({ error: "Assinatura ausente ou inválida." });
  }
  const receivedBytes = Buffer.from(received, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  if (receivedBytes.length !== expectedBytes.length || !timingSafeEqual(receivedBytes, expectedBytes)) {
    return res.status(401).json({ error: "Assinatura inválida." });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ error: "JSON inválido." });
  }

  const orderId = String(payload.order_id || payload.order_ref || "").trim();
  if (!orderId || orderId.length > 180) {
    return res.status(400).json({ error: "Identificador do pedido ausente." });
  }

  const eventType = String(payload.webhook_event_type || payload.event || payload.type || "unknown").slice(0, 80);
  const state = normalizeEvent(eventType, payload.order_status);
  const product = payload.Product || payload.product || {};
  const customer = payload.Customer || payload.customer || {};
  const productId = String(product.product_id || payload.product_id || "").slice(0, 180);
  const emailValue = typeof customer.email === "string" ? customer.email.trim().toLowerCase() : "";
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? emailValue : null;

  const record = {
    provider: "kiwify",
    orderId,
    orderStatus: String(payload.order_status || "").slice(0, 80),
    eventType,
    state,
    productId: productId || null,
    customerEmail: email,
    receivedAt: new Date().toISOString(),
    source: "verified_webhook"
  };

  const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  const safeEvent = eventType.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 60) || "unknown";

  try {
    await put(`kiwify-events/${safeOrderId}/${safeEvent}.json`, JSON.stringify(record), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 0
    });
  } catch {
    return res.status(500).json({ error: "Falha ao registrar o evento com segurança." });
  }

  return res.status(200).json({ received: true, state });
}
