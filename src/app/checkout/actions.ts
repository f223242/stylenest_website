'use server';

import { z } from 'zod';
import { type CustomerInfo, type Order, type OrderItem } from '@/lib/types';
import { getProductById } from '@/lib/data';
import { saveOrder, getOrder, getOrderByStripeSessionId, getOrdersCountSince } from '@/lib/db';
import { sendOrderEmails } from '@/lib/email';

const checkoutSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  address: z.string().min(5, 'Address is too short'),
  city: z.string().min(2, 'City is required'),
  zip: z.string().min(5, 'ZIP Code must be at least 5 digits'),
  paymentMethod: z.enum(['stripe', 'bank_transfer', 'easypaisa_jazzcash', 'cod']),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export async function createOrderAction(
  shippingData: CheckoutInput,
  cartItemsInput: Array<{ productId: string; size: string; quantity: number }>
) {
  try {
    // 1. Validate customer input
    const customer = checkoutSchema.parse(shippingData);

    // Rate limiting: max 5 orders per 15 minutes per email
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const recentOrdersCount = await getOrdersCountSince(customer.email, fifteenMinutesAgo);
    if (recentOrdersCount >= 5) {
      return {
        success: false,
        error: 'Too many orders have been placed from this email address recently. Please wait 15 minutes before trying again.',
      };
    }

    if (!cartItemsInput || cartItemsInput.length === 0) {
      return { success: false, error: 'Your cart is empty' };
    }

    // 2. Server-side validation: re-verify products and prices to prevent price manipulation
    const items: OrderItem[] = [];
    let subtotal = 0;

    for (const cartItem of cartItemsInput) {
      const dbProduct = getProductById(cartItem.productId);
      if (!dbProduct) {
        return { success: false, error: `Product with ID ${cartItem.productId} not found.` };
      }

      const itemPrice = dbProduct.price;
      subtotal += itemPrice * cartItem.quantity;

      items.push({
        productId: dbProduct.id,
        name: dbProduct.name,
        price: itemPrice,
        size: cartItem.size,
        quantity: cartItem.quantity,
      });
    }

    // 3. Shipping calculation: flat rate PKR 250, free for orders above PKR 5000
    const shipping = subtotal > 5000 ? 0 : 250;
    const total = subtotal + shipping;

    // 4. Generate unique Order ID
    const randomNum = Math.floor(10000 + Math.random() * 90000); // 5 digit number
    const orderId = `ORD-${randomNum}`;

    const order: Order = {
      id: orderId,
      customer: {
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        zip: customer.zip,
      },
      items,
      subtotal,
      shipping,
      total,
      paymentMethod: customer.paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      createdAt: new Date().toISOString(),
    };

    // Save initial order details to DB
    await saveOrder(order);

    // 5. Payment specific flow
    if (customer.paymentMethod === 'stripe') {
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';

      if (!stripeSecretKey) {
        console.warn('STRIPE_SECRET_KEY is not defined. Falling back to Demo/Simulation mode.');
        const mockSessionId = `mock_session_${order.id}`;
        
        // Update order with mock session ID
        order.stripeSessionId = mockSessionId;
        await saveOrder(order);

        return {
          success: true,
          paymentMethod: 'stripe',
          redirectUrl: `${appUrl}/checkout/success?session_id=${mockSessionId}`,
          orderId: order.id,
        };
      }

      try {
        const Stripe = require('stripe');
        const stripe = new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' });

        const lineItems = order.items.map((item) => ({
          price_data: {
            currency: 'pkr',
            product_data: {
              name: `${item.name} (${item.size})`,
              metadata: { productId: item.productId, size: item.size },
            },
            unit_amount: item.price * 100, // Stripe expects amount in lowest units
          },
          quantity: item.quantity,
        }));

        if (order.shipping > 0) {
          lineItems.push({
            price_data: {
              currency: 'pkr',
              product_data: {
                name: 'Shipping & Handling Charges',
                metadata: { productId: 'shipping', size: 'N/A' },
              },
              unit_amount: order.shipping * 100,
            },
            quantity: 1,
          });
        }

        const session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          line_items: lineItems,
          mode: 'payment',
          success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${appUrl}/checkout?canceled=true`,
          customer_email: customer.email,
          metadata: {
            orderId: order.id,
          },
        });

        // Save Stripe session ID to order
        order.stripeSessionId = session.id;
        await saveOrder(order);

        return {
          success: true,
          paymentMethod: 'stripe',
          redirectUrl: session.url,
          orderId: order.id,
        };
      } catch (stripeError: any) {
        console.error('Stripe Session Creation Error:', stripeError);
        return { success: false, error: `Stripe Integration Error: ${stripeError.message}` };
      }
    }

    // 6. Manual payment flows (Bank Transfer, EasyPaisa, Cash on Delivery)
    // Send confirmation emails immediately
    try {
      await sendOrderEmails(order);
    } catch (emailErr) {
      console.error('Non-blocking Email error during checkout:', emailErr);
    }

    return {
      success: true,
      paymentMethod: customer.paymentMethod,
      orderId: order.id,
    };
  } catch (error: any) {
    console.error('Checkout creation error:', error);
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors.map((e) => e.message).join(', ') };
    }
    return { success: false, error: error.message || 'An unexpected error occurred.' };
  }
}

export async function verifyStripePaymentAction(sessionId: string) {
  try {
    if (!sessionId) {
      return { success: false, error: 'Session ID is required.' };
    }

    // 1. Check if mock session (Simulation Mode)
    if (sessionId.startsWith('mock_session_')) {
      const orderId = sessionId.replace('mock_session_', '');
      const order = await getOrder(orderId);

      if (!order) {
        return { success: false, error: `Order with ID ${orderId} not found.` };
      }

      if (order.paymentStatus !== 'Paid') {
        order.paymentStatus = 'Paid';
        order.orderStatus = 'Processing';
        await saveOrder(order);
        
        try {
          await sendOrderEmails(order);
        } catch (emailErr) {
          console.error('Error sending confirmation emails for mock stripe:', emailErr);
        }
      }

      return { success: true, order };
    }

    // 2. Real Stripe session validation
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      return { success: false, error: 'Stripe configuration missing on server.' };
    }

    const Stripe = require('stripe');
    const stripe = new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' });
    
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!session || session.payment_status !== 'paid') {
      return { success: false, error: 'Payment not completed or verified.' };
    }

    // Retrieve order by Stripe session ID
    let order = await getOrderByStripeSessionId(sessionId);
    if (!order && session.metadata?.orderId) {
      order = await getOrder(session.metadata.orderId);
    }

    if (!order) {
      return { success: false, error: 'Corresponding order not found for this checkout session.' };
    }

    if (order.paymentStatus !== 'Paid') {
      order.paymentStatus = 'Paid';
      order.orderStatus = 'Processing';
      order.stripeSessionId = sessionId;
      await saveOrder(order);

      try {
        await sendOrderEmails(order);
      } catch (emailErr) {
        console.error('Error sending confirmation emails for real stripe:', emailErr);
      }
    }

    return { success: true, order };
  } catch (error: any) {
    console.error('Stripe verification error:', error);
    return { success: false, error: error.message || 'Error occurred while verifying payment.' };
  }
}

export async function getOrderAction(orderId: string) {
  try {
    const order = await getOrder(orderId);
    if (!order) {
      return { success: false, error: 'Order not found' };
    }
    return { success: true, order };
  } catch (error: any) {
    console.error('Error fetching order details:', error);
    return { success: false, error: error.message || 'Failed to retrieve order details.' };
  }
}
