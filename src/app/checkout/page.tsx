'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/context/cart-context';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { CreditCard, Landmark, Wallet, Truck, Loader2, ArrowRight, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import { createOrderAction, type CheckoutInput } from './actions';

const checkoutSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  address: z.string().min(5, 'Address must be at least 5 characters'),
  city: z.string().min(2, 'City is required'),
  zip: z.string().min(5, 'ZIP Code must be at least 5 characters'),
  paymentMethod: z.enum(['stripe', 'bank_transfer', 'easypaisa_jazzcash', 'cod']),
});

export default function CheckoutPage() {
  const router = useRouter();
  const { cart } = useCart();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      zip: '',
      paymentMethod: 'stripe',
    },
  });

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = subtotal > 5000 ? 0 : 250;
  const total = subtotal + shipping;

  const onSubmit = async (data: CheckoutInput) => {
    if (cart.length === 0) {
      toast({
        title: 'Your cart is empty',
        description: 'Please add items to your cart before checking out.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const cartItemsInput = cart.map((item) => ({
        productId: item.product.id,
        size: item.size,
        quantity: item.quantity,
      }));

      const response = await createOrderAction(data, cartItemsInput);

      if (!response.success) {
        toast({
          title: 'Checkout Failed',
          description: response.error || 'Something went wrong.',
          variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
      }

      toast({
        title: 'Order Created Successfully',
        description: 'Redirecting to complete your order...',
      });

      if (response.paymentMethod === 'stripe' && response.redirectUrl) {
        // Redirect to Stripe checkout page
        window.location.href = response.redirectUrl;
      } else {
        // Redirect to manual payment success screen
        router.push(`/checkout/success?order_id=${response.orderId}`);
      }
    } catch (err: any) {
      toast({
        title: 'System Error',
        description: err.message || 'Failed to place order. Please try again.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 max-w-md mx-auto">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-6">
          <ShoppingBag className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-3xl font-bold mb-3">Your Cart is Empty</h1>
        <p className="text-muted-foreground mb-8">
          You cannot checkout because there are no items in your shopping cart.
        </p>
        <Button onClick={() => router.push('/category/all')} className="w-full">
          Browse Products
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold font-headline mb-8 text-foreground">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side - Checkout Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Shipping Information Card */}
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-headline">Shipping Information</CardTitle>
                  <CardDescription>Enter the delivery details for your order</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Doe" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="john.doe@example.com" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="+92 300 1234567" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Street Address</FormLabel>
                        <FormControl>
                          <Input placeholder="House No, Street Name, Sector/Area" disabled={isSubmitting} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Lahore, Karachi, Islamabad" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="zip"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ZIP / Postal Code</FormLabel>
                          <FormControl>
                            <Input placeholder="54000" disabled={isSubmitting} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                </CardContent>
              </Card>

              {/* Payment Method Card */}
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-headline">Payment Method</CardTitle>
                  <CardDescription>Select how you would like to pay for your order</CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem className="space-y-4">
                        <FormControl>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            
                            {/* Stripe option */}
                            <label
                              className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:bg-muted/50 ${
                                field.value === 'stripe' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border'
                              }`}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                disabled={isSubmitting}
                                checked={field.value === 'stripe'}
                                onChange={() => field.onChange('stripe')}
                              />
                              <div className="p-2 bg-background rounded border mt-0.5">
                                <CreditCard className="h-5 w-5 text-primary-foreground" />
                              </div>
                              <div className="flex-1">
                                <p className="font-bold text-sm">Credit Card (Stripe)</p>
                                <p className="text-xs text-muted-foreground">Pay securely using Visa, Mastercard, or Amex.</p>
                              </div>
                            </label>

                            {/* Bank Transfer option */}
                            <label
                              className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:bg-muted/50 ${
                                field.value === 'bank_transfer' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border'
                              }`}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                disabled={isSubmitting}
                                checked={field.value === 'bank_transfer'}
                                onChange={() => field.onChange('bank_transfer')}
                              />
                              <div className="p-2 bg-background rounded border mt-0.5">
                                <Landmark className="h-5 w-5 text-primary-foreground" />
                              </div>
                              <div className="flex-1">
                                <p className="font-bold text-sm">Bank Transfer</p>
                                <p className="text-xs text-muted-foreground">Transfer directly to our bank account.</p>
                              </div>
                            </label>

                            {/* EasyPaisa / JazzCash option */}
                            <label
                              className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:bg-muted/50 ${
                                field.value === 'easypaisa_jazzcash' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border'
                              }`}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                disabled={isSubmitting}
                                checked={field.value === 'easypaisa_jazzcash'}
                                onChange={() => field.onChange('easypaisa_jazzcash')}
                              />
                              <div className="p-2 bg-background rounded border mt-0.5">
                                <Wallet className="h-5 w-5 text-primary-foreground" />
                              </div>
                              <div className="flex-1">
                                <p className="font-bold text-sm">EasyPaisa / JazzCash</p>
                                <p className="text-xs text-muted-foreground">Transfer to our local mobile wallet accounts.</p>
                              </div>
                            </label>

                            {/* Cash on Delivery option */}
                            <label
                              className={`flex items-start gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:bg-muted/50 ${
                                field.value === 'cod' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border'
                              }`}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                disabled={isSubmitting}
                                checked={field.value === 'cod'}
                                onChange={() => field.onChange('cod')}
                              />
                              <div className="p-2 bg-background rounded border mt-0.5">
                                <Truck className="h-5 w-5 text-primary-foreground" />
                              </div>
                              <div className="flex-1">
                                <p className="font-bold text-sm">Cash on Delivery</p>
                                <p className="text-xs text-muted-foreground">Pay in cash when your order is delivered.</p>
                              </div>
                            </label>

                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Submit Button */}
              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing Order...
                  </>
                ) : (
                  <>
                    Place Order (PKR {total.toFixed(2)})
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>

            </form>
          </Form>
        </div>

        {/* Right Side - Order Summary */}
        <div className="space-y-4">
          <Card className="border-border shadow-sm sticky top-24">
            <CardHeader>
              <CardTitle className="text-xl font-headline">Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              
              {/* Product List */}
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={`${item.product.id}-${item.size}`} className="flex items-center gap-3 py-1">
                    <div className="relative h-12 w-12 rounded border overflow-hidden flex-shrink-0 bg-muted">
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate text-foreground">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">Size: {item.size} | Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      PKR {(item.product.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <Separator />

              {/* Pricing breakdown */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-medium text-foreground">PKR {subtotal.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between items-center text-muted-foreground">
                  <div className="flex flex-col">
                    <span>Shipping</span>
                    {subtotal <= 5000 && (
                      <span className="text-[10px] text-primary-foreground font-semibold">
                        Free shipping above PKR 5,000!
                      </span>
                    )}
                  </div>
                  <span className="font-medium text-foreground">
                    {shipping === 0 ? <span className="text-green-600 font-bold">Free</span> : `PKR ${shipping.toFixed(2)}`}
                  </span>
                </div>

                <Separator className="my-2" />

                <div className="flex justify-between items-baseline font-bold text-lg pt-1">
                  <span className="font-headline">Total</span>
                  <span className="text-primary-foreground">PKR {total.toFixed(2)}</span>
                </div>
              </div>

            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
