export type Product = {
  id: string;
  name: string;
  price: number;
  originalPrice?: number; // Optional original price for sales
  image: string;
  description: string;
  sizes: string[];
  category: string;
};

export type CartItem = {
  product: Product;
  size: string;
  quantity: number;
};

export type Category = {
  name:string;
  slug: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  size: string;
  quantity: number;
};

export type CustomerInfo = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
};

export type Order = {
  id: string;
  customer: CustomerInfo;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: 'stripe' | 'bank_transfer' | 'easypaisa_jazzcash' | 'cod';
  paymentStatus: 'Pending' | 'Paid' | 'Failed';
  orderStatus: 'Pending' | 'Processing' | 'Completed' | 'Cancelled';
  createdAt: string;
  stripeSessionId?: string;
};
