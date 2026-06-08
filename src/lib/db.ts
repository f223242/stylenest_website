import { Order } from './types';
import fs from 'fs/promises';
import path from 'path';

// Firebase configuration structure
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || process.env.FIREBASE_APP_ID,
};

let db: any = null;
let isFirebase = false;

if (firebaseConfig.projectId) {
  try {
    const { initializeApp, getApps } = require('firebase/app');
    const { getFirestore } = require('firebase/firestore');
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getFirestore(app);
    isFirebase = true;
    console.log('Firebase Firestore initialized successfully as database.');
  } catch (error) {
    console.error('Failed to initialize Firebase database:', error);
  }
}

const LOCAL_DB_PATH = path.join(process.cwd(), 'src', 'lib', 'orders_db.json');

async function readLocalOrders(): Promise<Record<string, Order>> {
  try {
    const data = await fs.readFile(LOCAL_DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // If file doesn't exist, return empty object
    return {};
  }
}

async function writeLocalOrders(orders: Record<string, Order>): Promise<void> {
  try {
    await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(orders, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to write local database file:', error);
  }
}

export async function saveOrder(order: Order): Promise<void> {
  if (isFirebase && db) {
    const { doc, setDoc } = require('firebase/firestore');
    const orderRef = doc(db, 'orders', order.id);
    await setDoc(orderRef, order);
  } else {
    // In-memory or local file fallback
    if (process.env.NODE_ENV === 'development' || !process.env.VERCEL) {
      const orders = await readLocalOrders();
      orders[order.id] = order;
      await writeLocalOrders(orders);
    } else {
      // Ephemeral in-memory fallback on Vercel if firebase isn't configured
      console.warn('DB Warning: Writing to ephemeral memory storage on Vercel.');
      const g = global as any;
      g._ephemeralOrders = g._ephemeralOrders || {};
      g._ephemeralOrders[order.id] = order;
    }
  }
}

export async function getOrder(orderId: string): Promise<Order | null> {
  if (isFirebase && db) {
    const { doc, getDoc } = require('firebase/firestore');
    const orderRef = doc(db, 'orders', orderId);
    const snap = await getDoc(orderRef);
    if (snap.exists()) {
      return snap.data() as Order;
    }
    return null;
  } else {
    if (process.env.NODE_ENV === 'development' || !process.env.VERCEL) {
      const orders = await readLocalOrders();
      return orders[orderId] || null;
    } else {
      const g = global as any;
      return (g._ephemeralOrders || {})[orderId] || null;
    }
  }
}

export async function getOrderByStripeSessionId(sessionId: string): Promise<Order | null> {
  if (isFirebase && db) {
    const { collection, query, where, getDocs, limit } = require('firebase/firestore');
    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, where('stripeSessionId', '==', sessionId), limit(1));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return querySnapshot.docs[0].data() as Order;
    }
    return null;
  } else {
    let allOrders: Record<string, Order> = {};
    if (process.env.NODE_ENV === 'development' || !process.env.VERCEL) {
      allOrders = await readLocalOrders();
    } else {
      const g = global as any;
      allOrders = g._ephemeralOrders || {};
    }
    const order = Object.values(allOrders).find(o => o.stripeSessionId === sessionId);
    return order || null;
  }
}

export async function updateOrderPaymentStatus(
  orderId: string, 
  paymentStatus: 'Pending' | 'Paid' | 'Failed',
  stripeSessionId?: string
): Promise<void> {
  const order = await getOrder(orderId);
  if (!order) {
    throw new Error(`Order with ID ${orderId} not found`);
  }
  
  order.paymentStatus = paymentStatus;
  if (paymentStatus === 'Paid') {
    order.orderStatus = 'Processing';
  }
  if (stripeSessionId) {
    order.stripeSessionId = stripeSessionId;
  }
  
  await saveOrder(order);
}

export async function getOrdersCountSince(email: string, sinceIsoString: string): Promise<number> {
  if (isFirebase && db) {
    const { collection, query, where, getDocs } = require('firebase/firestore');
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('customer.email', '==', email),
      where('createdAt', '>=', sinceIsoString)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } else {
    let allOrders: Record<string, Order> = {};
    if (process.env.NODE_ENV === 'development' || !process.env.VERCEL) {
      allOrders = await readLocalOrders();
    } else {
      const g = global as any;
      allOrders = g._ephemeralOrders || {};
    }
    return Object.values(allOrders).filter(
      (o) => o.customer.email.toLowerCase() === email.toLowerCase() && o.createdAt >= sinceIsoString
    ).length;
  }
}
