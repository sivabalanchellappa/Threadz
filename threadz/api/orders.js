import { adminServices, requireUser, sendError } from './_firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const user = await requireUser(req);
    const { db } = adminServices();
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];
    const address = body.address || {};
    const paymentMethod = body.paymentMethod === 'cod' ? 'cod' : 'razorpay';
    if (!items.length || items.length > 30) throw Object.assign(new Error('Your bag is empty or contains too many items.'), { status: 400 });
    if (!address.name || !address.phone || !address.address || !address.city || !address.state || !/^\d{6}$/.test(String(address.pincode || ''))) {
      throw Object.assign(new Error('Please complete all delivery details with a valid 6-digit PIN code.'), { status: 400 });
    }

    // Always calculate prices from Firestore, never from browser-submitted amounts.
    const verifiedItems = [];
    for (const line of items) {
      const id = String(line.id || '').trim();
      const qty = Math.max(1, Math.min(10, Math.floor(Number(line.qty) || 1)));
      if (!id) continue;
      const snap = await db.collection('products').doc(id).get();
      if (!snap.exists) throw Object.assign(new Error(`A product in your bag is no longer available (${id}).`), { status: 409 });
      const product = snap.data();
      const price = Number(product.price);
      if (!Number.isFinite(price) || price <= 0) throw Object.assign(new Error('A product has an invalid price. Please contact the store.'), { status: 400 });
      verifiedItems.push({ productId: id, name: product.name || 'Threadz item', price, quantity: qty, image: product.image || '' });
    }
    if (!verifiedItems.length) throw Object.assign(new Error('Your bag is empty.'), { status: 400 });
    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = subtotal >= 999 ? 0 : 49;
    const total = subtotal + shipping;
    const orderRef = db.collection('orders').doc();
    const baseOrder = {
      userId: user.uid,
      customerEmail: user.email || '',
      customerName: String(address.name).slice(0, 100),
      items: verifiedItems,
      address: {
        name: String(address.name).slice(0, 100), phone: String(address.phone).slice(0, 20),
        address: String(address.address).slice(0, 250), city: String(address.city).slice(0, 80),
        state: String(address.state).slice(0, 80), pincode: String(address.pincode).slice(0, 6),
      },
      subtotal, shipping, total, currency: 'INR',
      paymentMethod, paymentStatus: paymentMethod === 'cod' ? 'pending' : 'awaiting_payment',
      status: paymentMethod === 'cod' ? 'Placed' : 'Awaiting payment',
      createdAt: new Date().toISOString(),
    };

    if (paymentMethod === 'cod') {
      await orderRef.set(baseOrder);
      return res.status(201).json({ orderId: orderRef.id, total });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_U6Pspc3zg3viE8';
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) throw Object.assign(new Error('Online payments are not configured yet. Choose Cash on delivery or contact the store.'), { status: 503 });
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: Math.round(total * 100), currency: 'INR', receipt: orderRef.id.slice(0, 40), notes: { threadzOrderId: orderRef.id, customerUid: user.uid } }),
    });
    const razorpayOrder = await response.json();
    if (!response.ok) throw Object.assign(new Error(razorpayOrder.error?.description || 'Payment provider could not create an order.'), { status: 502 });
    await orderRef.set({ ...baseOrder, razorpayOrderId: razorpayOrder.id });
    return res.status(201).json({ orderId: orderRef.id, keyId, razorpayOrderId: razorpayOrder.id, amount: razorpayOrder.amount, total });
  } catch (error) {
    return sendError(res, error);
  }
}
