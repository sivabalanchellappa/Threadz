import crypto from 'node:crypto';
import { adminServices, requireUser, sendError } from './_firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const user = await requireUser(req);
    const { db } = adminServices();
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body || {};
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw Object.assign(new Error('Payment verification details are incomplete.'), { status: 400 });
    }
    const orderRef = db.collection('orders').doc(String(orderId));
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) throw Object.assign(new Error('Order not found.'), { status: 404 });
    const order = orderSnap.data();
    if (order.userId !== user.uid) throw Object.assign(new Error('You do not have access to this order.'), { status: 403 });
    if (order.razorpayOrderId !== razorpayOrderId) throw Object.assign(new Error('Payment order does not match.'), { status: 400 });
    if (order.paymentStatus === 'paid') return res.status(200).json({ verified: true, orderId });

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_U6Pspc3zg3viE8';
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !secret) throw Object.assign(new Error('Payment verification is not configured.'), { status: 503 });
    const expected = crypto.createHmac('sha256', secret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(String(razorpaySignature), 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw Object.assign(new Error('Payment signature could not be verified. Please contact support before retrying.'), { status: 400 });
    }

    // A valid checkout signature is necessary, but also confirm the payment
    // belongs to this Razorpay order and has actually been captured.
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${secret}`).toString('base64')}` },
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== razorpayOrderId ||
        Number(payment.amount) !== Math.round(Number(order.total) * 100) ||
        payment.currency !== 'INR' || payment.status !== 'captured') {
      throw Object.assign(new Error('The payment is not captured or does not match this order. Please contact support before retrying.'), { status: 409 });
    }
    await orderRef.update({ paymentStatus: 'paid', status: 'Placed', razorpayPaymentId: String(razorpayPaymentId), paidAt: new Date().toISOString() });
    return res.status(200).json({ verified: true, orderId });
  } catch (error) {
    return sendError(res, error);
  }
}
