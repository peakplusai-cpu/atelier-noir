import { getOrder, updateOrder } from "@/lib/orders";
import { isCvscomCodNotice, isNumberNotice, isPaidNotice, newebpayConfig, openTrade, type ParsedTrade } from "@/lib/newebpay";

export const dynamic = "force-dynamic";

export async function applyTrade(trade: ParsedTrade): Promise<Response> {
  const order = await getOrder(trade.orderNo);
  if (!order) return new Response("missing", { status: 404 });
  if (Math.round(order.total) !== trade.amount) return new Response("amount", { status: 400 });

  const pickup = trade.pickup ?? undefined;
  const paymentBase = {
    method: trade.paymentType,
    tradeNo: trade.tradeNo,
    bankCode: trade.bankCode || undefined,
    codeNo: trade.codeNo || undefined,
    expireDate: trade.expireDate || undefined,
  };

  if (order.status === "paid" || order.status === "completed") {
    if (pickup) await updateOrder(order.code, { pickup });
    return new Response("OK");
  }

  if (isPaidNotice(trade)) {
    if (order.status === "shipped") {
      await updateOrder(order.code, {
        paymentOrderId: trade.tradeNo || order.paymentOrderId,
        paymentCaptureId: trade.tradeNo || order.paymentCaptureId,
        amountPaidCents: trade.amount * 100,
        paidAt: new Date().toISOString(),
        payment: paymentBase,
        ...(pickup ? { pickup } : {}),
      });
      return new Response("OK");
    }
    await updateOrder(
      order.code,
      {
        status: "paid",
        paymentOrderId: trade.tradeNo || order.paymentOrderId,
        paymentCaptureId: trade.tradeNo || order.paymentCaptureId,
        amountPaidCents: trade.amount * 100,
        paidAt: new Date().toISOString(),
        payment: paymentBase,
        ...(pickup ? { pickup } : {}),
      },
      ["pending", "review", "cod"]
    );
    return new Response("OK");
  }

  if (isCvscomCodNotice(trade)) {
    await updateOrder(
      order.code,
      {
        status: "cod",
        paymentOrderId: trade.tradeNo || order.paymentOrderId,
        payment: { method: "CVSCOM", tradeNo: trade.tradeNo || undefined },
        ...(pickup ? { pickup } : {}),
      },
      ["pending", "cod"]
    );
    return new Response("OK");
  }

  if (isNumberNotice(trade)) {
    await updateOrder(order.code, {
      paymentOrderId: trade.tradeNo || order.paymentOrderId,
      payment: paymentBase,
      ...(pickup ? { pickup } : {}),
    });
    return new Response("OK");
  }

  if (pickup) {
    await updateOrder(order.code, { pickup, payment: { ...paymentBase, method: trade.paymentType || order.payment?.method || "CVSCOM" } });
  }
  return new Response("OK");
}

export async function POST(request: Request) {
  const config = newebpayConfig();
  if (!config) return new Response("disabled", { status: 503 });
  const form = await request.formData();
  const trade = openTrade(
    { TradeInfo: String(form.get("TradeInfo") ?? ""), TradeSha: String(form.get("TradeSha") ?? "") },
    config.hashKey,
    config.hashIv
  );
  if (!trade) return new Response("invalid", { status: 400 });
  return applyTrade(trade);
}
