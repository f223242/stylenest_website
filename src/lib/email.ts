import { Order } from './types';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'zubairyaqoob097@gmail.com';

function generateEmailTemplate(order: Order, isAdmin: boolean): string {
  const isStripe = order.paymentMethod === 'stripe';
  const isBank = order.paymentMethod === 'bank_transfer';
  const isEasyPaisa = order.paymentMethod === 'easypaisa_jazzcash';
  const isCod = order.paymentMethod === 'cod';

  let paymentInstructions = '';
  if (isBank) {
    paymentInstructions = `
      <div style="background-color: #f0fdf4; border: 1px solid #bcf0da; padding: 16px; border-radius: 8px; margin-top: 20px;">
        <h3 style="color: #166534; margin-top: 0; margin-bottom: 8px;">Bank Transfer Instructions</h3>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Bank Name:</strong> Bank Al Habib</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Account Title:</strong> StyleNest Store</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Account Number:</strong> 1029-0095-0123-01</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>IBAN:</strong> PK64BAHL10290095012301</p>
        <p style="margin: 12px 0 0 0; font-size: 13px; color: #15803d; font-style: italic;">
          * Please transfer the exact amount and send a screenshot of the receipt along with your Order ID (<strong>${order.id}</strong>) to <a href="mailto:${ADMIN_EMAIL}">${ADMIN_EMAIL}</a> or via WhatsApp to confirm your order.
        </p>
      </div>
    `;
  } else if (isEasyPaisa) {
    paymentInstructions = `
      <div style="background-color: #f0fdf4; border: 1px solid #bcf0da; padding: 16px; border-radius: 8px; margin-top: 20px;">
        <h3 style="color: #166534; margin-top: 0; margin-bottom: 8px;">EasyPaisa / JazzCash Instructions</h3>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Account Name:</strong> Malik Zubair</p>
        <p style="margin: 4px 0; font-size: 14px;"><strong>Mobile Number:</strong> +92 300 1234567</p>
        <p style="margin: 12px 0 0 0; font-size: 13px; color: #15803d; font-style: italic;">
          * Please send the payment of PKR ${order.total.toFixed(2)} to the number above and share a screenshot of the transfer with your Order ID (<strong>${order.id}</strong>) to <a href="mailto:${ADMIN_EMAIL}">${ADMIN_EMAIL}</a> or via WhatsApp.
        </p>
      </div>
    `;
  } else if (isCod) {
    paymentInstructions = `
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; margin-top: 20px;">
        <h3 style="color: #334155; margin-top: 0; margin-bottom: 8px;">Cash on Delivery (COD)</h3>
        <p style="margin: 4px 0; font-size: 14px; color: #475569;">
          Please prepare PKR ${order.total.toFixed(2)} in cash to pay the courier agent upon receiving your package.
        </p>
      </div>
    `;
  } else if (isStripe) {
    paymentInstructions = `
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px; margin-top: 20px;">
        <h3 style="color: #334155; margin-top: 0; margin-bottom: 8px;">Credit Card Payment</h3>
        <p style="margin: 4px 0; font-size: 14px; color: #475569;">
          Status: <strong>${order.paymentStatus}</strong>
        </p>
      </div>
    `;
  }

  const itemsHtml = order.items.map(item => `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
        <p style="margin: 0; font-weight: bold; color: #1e293b;">${item.name}</p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">Size: ${item.size} | Qty: ${item.quantity}</p>
      </td>
      <td style="padding: 12px 0; text-align: right; border-bottom: 1px solid #e2e8f0; color: #1e293b; font-weight: bold;">
        PKR ${(item.price * item.quantity).toFixed(2)}
      </td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${isAdmin ? 'New Order Notification' : 'Order Confirmation'}</title>
    </head>
    <body style="font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
        <!-- Header -->
        <tr>
          <td style="background-color: #B2BEB5; padding: 40px 20px; text-align: center; color: #ffffff;">
            <h1 style="margin: 0; font-size: 28px; letter-spacing: 1px; font-family: Georgia, serif;">StyleNest</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">
              ${isAdmin ? `New Order Received - ${order.id}` : `Thank you for your order, ${order.customer.firstName}!`}
            </p>
          </td>
        </tr>
        
        <!-- Content -->
        <tr>
          <td style="padding: 30px 40px;">
            <p style="font-size: 16px; color: #334155; line-height: 1.5; margin-top: 0;">
              ${isAdmin 
                ? `A new order has been placed on StyleNest. Below are the order and customer details.` 
                : `We're excited to let you know that we've received your order and are getting it ready. Your order details are below:`}
            </p>
            
            <p style="font-size: 14px; color: #64748b; margin-bottom: 20px;">
              <strong>Order ID:</strong> ${order.id}<br/>
              <strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleString()}
            </p>
            
            <!-- Shipping Information -->
            <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
              <tr>
                <td style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 8px;">
                  <h3 style="color: #4A4A4A; margin-top: 0; margin-bottom: 8px; font-size: 16px;">Shipping Address</h3>
                  <p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>Name:</strong> ${order.customer.firstName} ${order.customer.lastName}</p>
                  <p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>Address:</strong> ${order.customer.address}</p>
                  <p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>City/ZIP:</strong> ${order.customer.city}, ${order.customer.zip}</p>
                  <p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>Phone:</strong> ${order.customer.phone}</p>
                  <p style="margin: 4px 0; font-size: 14px; color: #334155;"><strong>Email:</strong> ${order.customer.email}</p>
                </td>
              </tr>
            </table>

            <!-- Order Items -->
            <h3 style="color: #4A4A4A; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 0;">Order Summary</h3>
            <table cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
              ${itemsHtml}
              <tr>
                <td style="padding: 12px 0; font-size: 14px; color: #64748b;">Subtotal</td>
                <td style="padding: 12px 0; text-align: right; font-size: 14px; color: #334155;">PKR ${order.subtotal.toFixed(2)}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-size: 14px; color: #64748b;">Shipping</td>
                <td style="padding: 6px 0; text-align: right; font-size: 14px; color: #334155;">
                  ${order.shipping === 0 ? 'Free' : `PKR ${order.shipping.toFixed(2)}`}
                </td>
              </tr>
              <tr>
                <td style="padding: 16px 0 0 0; font-size: 18px; font-weight: bold; color: #1e293b; border-top: 2px solid #e2e8f0;">Total</td>
                <td style="padding: 16px 0 0 0; text-align: right; font-size: 18px; font-weight: bold; color: #B2BEB5; border-top: 2px solid #e2e8f0;">
                  PKR ${order.total.toFixed(2)}
                </td>
              </tr>
            </table>

            <!-- Payment Details & Instructions -->
            <h3 style="color: #4A4A4A; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 8px;">Payment Details</h3>
            <p style="margin: 4px 0; font-size: 14px; color: #334155;">
              <strong>Payment Method:</strong> ${order.paymentMethod.replace('_', ' ').toUpperCase()}<br/>
              <strong>Payment Status:</strong> ${order.paymentStatus}
            </p>
            
            ${paymentInstructions}
          </td>
        </tr>
        
        <!-- Footer -->
        <tr>
          <td style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
              StyleNest Clothing Store. All rights reserved.<br/>
              Need help? Reply to this email or contact customer service.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export async function sendOrderEmails(order: Order): Promise<void> {
  const customerHtml = generateEmailTemplate(order, false);
  const adminHtml = generateEmailTemplate(order, true);

  // 1. Try Resend
  if (process.env.RESEND_API_KEY) {
    try {
      console.log('Sending emails via Resend...');
      const sendViaResend = async (to: string, subject: string, html: string) => {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'StyleNest <onboarding@resend.dev>',
            to: [to],
            subject: subject,
            html: html,
          }),
        });
        
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Resend API returned status ${res.status}: ${errText}`);
        }
        
        return res.json();
      };

      // Send customer confirmation
      await sendViaResend(
        order.customer.email,
        `Order Confirmation - ${order.id}`,
        customerHtml
      );
      console.log(`Order confirmation email sent to customer: ${order.customer.email}`);

      // Send admin notification
      await sendViaResend(
        ADMIN_EMAIL,
        `New Order Alert: ${order.id} from ${order.customer.firstName}`,
        adminHtml
      );
      console.log(`Order alert email sent to admin: ${ADMIN_EMAIL}`);
      return;
    } catch (error) {
      console.error('Error sending emails via Resend:', error);
    }
  }

  // 2. Try SMTP Nodemailer
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      console.log('Sending emails via SMTP Nodemailer...');
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      // Send customer confirmation
      await transporter.sendMail({
        from: `"StyleNest Store" <${process.env.SMTP_USER}>`,
        to: order.customer.email,
        subject: `Order Confirmation - ${order.id}`,
        html: customerHtml,
      });
      console.log(`Order confirmation email sent to customer (SMTP): ${order.customer.email}`);

      // Send admin notification
      await transporter.sendMail({
        from: `"StyleNest Store" <${process.env.SMTP_USER}>`,
        to: ADMIN_EMAIL,
        subject: `New Order Alert: ${order.id}`,
        html: adminHtml,
      });
      console.log(`Order alert email sent to admin (SMTP): ${ADMIN_EMAIL}`);
      return;
    } catch (error) {
      console.error('Error sending emails via SMTP:', error);
    }
  }

  // 3. Fallback: Log to console in development
  console.log('\n========================================================================');
  console.log('📬  [DEV EMAIL SIMULATION] NO RESEND_API_KEY OR SMTP_HOST DETECTED.');
  console.log(`To: Customer (${order.customer.email})`);
  console.log(`Subject: Order Confirmation - ${order.id}`);
  console.log(`Payment Method: ${order.paymentMethod}`);
  console.log('-------------------- CUSTOMER EMAIL CONTENT PREVIEW --------------------');
  console.log(`Hello ${order.customer.firstName}, your order ${order.id} for PKR ${order.total.toFixed(2)} is received!`);
  if (order.paymentMethod !== 'stripe') {
    console.log(`Payment Instructions: ${order.paymentMethod === 'bank_transfer' ? 'Bank Al Habib' : 'EasyPaisa Malik Zubair'}`);
  }
  console.log('========================================================================');

  console.log('\n========================================================================');
  console.log(`To: Admin (${ADMIN_EMAIL})`);
  console.log(`Subject: New Order Alert: ${order.id}`);
  console.log('--------------------- ADMIN EMAIL CONTENT PREVIEW ---------------------');
  console.log(`New order ${order.id} received from ${order.customer.firstName} ${order.customer.lastName}.`);
  console.log(`Items: ${order.items.map(i => `${i.name} (${i.size}) x${i.quantity}`).join(', ')}`);
  console.log(`Delivery Address: ${order.customer.address}, ${order.customer.city}`);
  console.log('========================================================================\n');
}
