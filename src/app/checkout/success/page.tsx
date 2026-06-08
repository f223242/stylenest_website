'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useCart } from '@/context/cart-context';
import { CheckCircle, AlertTriangle, Loader2, ArrowLeft, Landmark, Wallet, Truck, CreditCard, ShoppingBag } from 'lucide-react';
import { type Order } from '@/lib/types';
import Image from 'next/image';
import { Separator } from '@/components/ui/separator';
import { verifyStripePaymentAction, getOrderAction } from '../actions';

const ADMIN_EMAIL = 'zubairyaqoob097@gmail.com';

function SuccessPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { clearCart } = useCart();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('order_id');

  useEffect(() => {
    // Clear cart immediately on successful checkout confirmation mount
    clearCart();
  }, [clearCart]);

  useEffect(() => {
    async function loadOrder() {
      try {
        setLoading(true);
        if (sessionId) {
          // Verify Stripe payment
          const res = await verifyStripePaymentAction(sessionId);
          if (res.success && res.order) {
            setOrder(res.order);
          } else {
            setError(res.error || 'Failed to verify credit card payment.');
          }
        } else if (orderId) {
          // Fetch order details
          const res = await getOrderAction(orderId);
          if (res.success && res.order) {
            setOrder(res.order);
          } else {
            setError(res.error || 'Failed to load order details.');
          }
        } else {
          setError('No order reference or payment session found.');
        }
      } catch (err: any) {
        console.error('Success page loading error:', err);
        setError(err.message || 'An error occurred.');
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [sessionId, orderId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-12 h-12 text-primary-foreground animate-spin mb-4" />
        <h2 className="text-2xl font-bold font-headline mb-2">Verifying Your Order</h2>
        <p className="text-muted-foreground">Please wait while we confirm your payment and secure your order details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 max-w-md mx-auto">
        <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center mb-6">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="text-3xl font-bold font-headline mb-3 text-destructive">Checkout Status Error</h1>
        <p className="text-muted-foreground mb-8">
          {error || 'Unable to load order confirmation. If you have been charged, please contact support.'}
        </p>
        <div className="flex gap-4 w-full">
          <Button variant="outline" onClick={() => router.push('/checkout')} className="flex-1">
            Back to Checkout
          </Button>
          <Button onClick={() => router.push('/')} className="flex-1">
            Home Page
          </Button>
        </div>
      </div>
    );
  }

  const isStripe = order.paymentMethod === 'stripe';
  const isBank = order.paymentMethod === 'bank_transfer';
  const isEasyPaisa = order.paymentMethod === 'easypaisa_jazzcash';
  const isCod = order.paymentMethod === 'cod';

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Hero Header */}
      <div className="flex flex-col items-center text-center mb-8">
        <CheckCircle className="w-20 h-20 text-green-500 mb-4" />
        <h1 className="text-4xl font-bold font-headline mb-2 text-foreground">Order Confirmed!</h1>
        <p className="text-muted-foreground max-w-lg">
          Thank you for choosing StyleNest. Your order has been registered and is currently in <strong className="text-foreground">{order.orderStatus}</strong> status.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        
        {/* Left Side (Column Span 2) - Instructions and Summary */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Payment Instructions Details */}
          {isBank && (
            <Card className="border-green-200 bg-green-50/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded">
                    <Landmark className="h-5 w-5 text-green-700" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-green-900 font-headline">Pending Bank Transfer Payment</CardTitle>
                    <CardDescription className="text-green-700">Please complete the transfer to verify your order</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-green-950">
                <div className="bg-background p-4 rounded border border-green-100 space-y-2">
                  <p><strong>Bank Name:</strong> Bank Al Habib</p>
                  <p><strong>Account Title:</strong> StyleNest Store</p>
                  <p><strong>Account Number:</strong> 1029-0095-0123-01</p>
                  <p><strong>IBAN:</strong> PK64BAHL10290095012301</p>
                  <p><strong>Required Amount:</strong> <strong className="text-base text-primary-foreground">PKR {order.total.toFixed(2)}</strong></p>
                </div>
                <div className="space-y-2 text-xs leading-relaxed text-green-800 italic">
                  <p>
                    1. Send the payment of <strong>PKR {order.total.toFixed(2)}</strong> using your mobile banking application or ATM.
                  </p>
                  <p>
                    2. Take a screenshot of the transaction receipt.
                  </p>
                  <p>
                    3. Email the screenshot along with your Order ID (<strong>{order.id}</strong>) to <a href={`mailto:${ADMIN_EMAIL}`} className="font-bold underline">{ADMIN_EMAIL}</a> or send it via WhatsApp.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {isEasyPaisa && (
            <Card className="border-green-200 bg-green-50/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded">
                    <Wallet className="h-5 w-5 text-green-700" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-green-900 font-headline">Pending Mobile Wallet Payment</CardTitle>
                    <CardDescription className="text-green-700">EasyPaisa or JazzCash transaction required</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-green-950">
                <div className="bg-background p-4 rounded border border-green-100 space-y-2">
                  <p><strong>Wallet Type:</strong> EasyPaisa / JazzCash</p>
                  <p><strong>Account Name:</strong> Malik Zubair</p>
                  <p><strong>Mobile Number:</strong> +92 300 1234567</p>
                  <p><strong>Required Amount:</strong> <strong className="text-base text-primary-foreground">PKR {order.total.toFixed(2)}</strong></p>
                </div>
                <div className="space-y-2 text-xs leading-relaxed text-green-800 italic">
                  <p>
                    1. Send the payment of <strong>PKR {order.total.toFixed(2)}</strong> to the mobile wallet number listed above.
                  </p>
                  <p>
                    2. Capture the transfer confirmation screen.
                  </p>
                  <p>
                    3. Share the confirmation image and your Order ID (<strong>{order.id}</strong>) to <a href={`mailto:${ADMIN_EMAIL}`} className="font-bold underline">{ADMIN_EMAIL}</a> or via WhatsApp.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {isCod && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded">
                    <Truck className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-headline">Cash on Delivery (COD)</CardTitle>
                    <CardDescription>Payment will be collected at your doorstep</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2 text-muted-foreground">
                <p>
                  Your order is being processed and will be shipped soon. Please prepare the total amount of <strong>PKR {order.total.toFixed(2)}</strong> in cash.
                </p>
                <p className="text-xs">
                  Our delivery courier agent will collect the payment at the time of package delivery.
                </p>
              </CardContent>
            </Card>
          )}

          {isStripe && (
            <Card className="border-green-200 bg-green-50/10">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded">
                    <CreditCard className="h-5 w-5 text-green-700" />
                  </div>
                  <div>
                    <CardTitle className="text-lg text-green-950 font-headline">Credit Card Payment Successful</CardTitle>
                    <CardDescription className="text-green-700">Thank you for your transaction via Stripe</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2 text-green-900">
                <p>
                  Your transaction has been securely processed. The payment status is updated to <strong>{order.paymentStatus}</strong>.
                </p>
                <p className="text-xs">
                  Stripe Session Reference: <span className="font-mono text-[11px] bg-background px-1.5 py-0.5 rounded border">{order.stripeSessionId}</span>
                </p>
              </CardContent>
            </Card>
          )}

          {/* Delivery Details */}
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-headline">Shipping details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase font-semibold">Recipient Name</p>
                <p className="font-bold">{order.customer.firstName} {order.customer.lastName}</p>
                <p className="text-muted-foreground">{order.customer.email}</p>
                <p className="text-muted-foreground">{order.customer.phone}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase font-semibold">Delivery Address</p>
                <p className="font-bold">{order.customer.address}</p>
                <p className="text-muted-foreground">{order.customer.city}, {order.customer.zip}</p>
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Right Side (Column Span 1) - Order Details Box */}
        <div className="space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-base font-headline">Order Details</CardTitle>
              <div className="flex flex-col gap-1 text-xs text-muted-foreground mt-1.5">
                <div className="flex justify-between">
                  <span>Order ID:</span>
                  <span className="font-mono font-bold text-foreground">{order.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="font-bold text-primary-foreground">{order.orderStatus}</span>
                </div>
                <div className="flex justify-between">
                  <span>Method:</span>
                  <span className="font-bold uppercase text-foreground">{order.paymentMethod.replace('_', ' ')}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Separator />

              {/* Items List */}
              <div className="space-y-3">
                {order.items.map((item) => (
                  <div key={`${item.productId}-${item.size}`} className="flex justify-between text-xs items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">{item.name}</p>
                      <p className="text-muted-foreground">Size: {item.size} | Qty: {item.quantity}</p>
                    </div>
                    <p className="font-bold text-foreground">
                      PKR {(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <Separator />

              {/* Pricing breakdown */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-medium text-foreground">PKR {order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span className="font-medium text-foreground">
                    {order.shipping === 0 ? 'Free' : `PKR ${order.shipping.toFixed(2)}`}
                  </span>
                </div>
                <Separator className="my-1" />
                <div className="flex justify-between font-bold text-sm">
                  <span>Total Paid</span>
                  <span className="text-primary-foreground">PKR {order.total.toFixed(2)}</span>
                </div>
              </div>

            </CardContent>
          </Card>

          <Button asChild size="lg" className="w-full">
            <Link href="/category/all">
              Continue Shopping
            </Link>
          </Button>
        </div>

      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-12 h-12 text-primary-foreground animate-spin mb-4" />
        <h2 className="text-2xl font-bold font-headline mb-2">Loading Order Confirmation</h2>
        <p className="text-muted-foreground">Retrieving checkout data...</p>
      </div>
    }>
      <SuccessPageContent />
    </Suspense>
  );
}
