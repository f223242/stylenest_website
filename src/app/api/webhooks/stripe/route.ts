import { NextRequest, NextResponse } from 'next/server';
import { getOrder, getOrderByStripeSessionId, saveOrder } from '@/lib/db';
import { sendOrderEmails } from '@/lib/email';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') || '';

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecretKey) {
    return NextResponse.json({ error: 'Stripe secret key missing' }, { status: 500 });
  }

  const Stripe = require('stripe');
  const stripe = new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' });

  let event;

  try {
    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } else {
      console.warn('Stripe Webhook: Webhook secret not configured. Proceeding without signature verification.');
      event = JSON.parse(body);
    }
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object;
    const sessionId = session.id;
    const orderId = session.metadata?.orderId;

    try {
      let order = await getOrderByStripeSessionId(sessionId);
      if (!order && orderId) {
        order = await getOrder(orderId);
      }

      if (order) {
        if (order.paymentStatus !== 'Paid') {
          order.paymentStatus = 'Paid';
          order.orderStatus = 'Processing';
          order.stripeSessionId = sessionId;
          await saveOrder(order);
          await sendOrderEmails(order);
          console.log(`Webhook: Order ${order.id} updated to PAID and confirmation emails sent.`);
        } else {
          console.log(`Webhook: Order ${order.id} was already marked as PAID.`);
        }
      } else {
        console.error(`Webhook: Order not found for session ${sessionId} or orderId ${orderId}`);
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
    } catch (dbErr: any) {
      console.error('Webhook: Database update failed:', dbErr);
      return NextResponse.json({ error: `Database Error: ${dbErr.message}` }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}

export const dynamic = 'force-dynamic';
