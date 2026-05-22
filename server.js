require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── In-memory store (replace with Supabase/PostgreSQL for production) ──
const bookings = [];
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'aga-admin-2025';

// ── Helpers ──
function genRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let r = 'AGA-';
  for (let i = 0; i < 6; i++) r += chars[Math.floor(Math.random() * chars.length)];
  return r;
}

function getStats() {
  const total = bookings.length;
  const pending = bookings.filter(b => b.status === 'pending').length;
  const confirmed = bookings.filter(b => b.status === 'confirmed').length;
  const paid = bookings.filter(b => b.paymentStatus === 'deposit_paid' || b.paymentStatus === 'paid_in_full').length;
  const revenue = bookings
    .filter(b => b.paymentStatus !== 'unpaid')
    .reduce((sum, b) => sum + (b.depositAmount || 0), 0);
  return { total, pending, confirmed, paid, revenue };
}

// ── Routes ──

// Submit new booking enquiry
app.post('/api/bookings', (req, res) => {
  const booking = {
    id: uuidv4(),
    ref: genRef(),
    ...req.body,
    status: 'pending',
    paymentStatus: 'unpaid',
    depositAmount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    notes: [],
    timeline: [
      { event: 'Enquiry received', time: new Date().toISOString() }
    ]
  };
  bookings.unshift(booking);
  res.json({ success: true, ref: booking.ref, id: booking.id });
});

// Get all bookings (admin)
app.get('/api/admin/bookings', (req, res) => {
  const { auth } = req.headers;
  if (auth !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorised' });
  const { status, service, search } = req.query;
  let results = [...bookings];
  if (status && status !== 'all') results = results.filter(b => b.status === status);
  if (service && service !== 'all') results = results.filter(b => b.services && b.services.includes(service));
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(b =>
      (b.firstName + ' ' + b.lastName).toLowerCase().includes(q) ||
      b.email?.toLowerCase().includes(q) ||
      b.ref?.toLowerCase().includes(q)
    );
  }
  res.json({ bookings: results, stats: getStats() });
});

// Get single booking
app.get('/api/admin/bookings/:id', (req, res) => {
  const { auth } = req.headers;
  if (auth !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorised' });
  const booking = bookings.find(b => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  res.json(booking);
});

// Update booking status
app.patch('/api/admin/bookings/:id', (req, res) => {
  const { auth } = req.headers;
  if (auth !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorised' });
  const booking = bookings.find(b => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  const { status, paymentStatus, depositAmount, note, assignedTo } = req.body;
  if (status) {
    booking.timeline.push({ event: `Status changed to ${status}`, time: new Date().toISOString() });
    booking.status = status;
  }
  if (paymentStatus) {
    booking.timeline.push({ event: `Payment status: ${paymentStatus}`, time: new Date().toISOString() });
    booking.paymentStatus = paymentStatus;
  }
  if (depositAmount !== undefined) booking.depositAmount = depositAmount;
  if (assignedTo !== undefined) booking.assignedTo = assignedTo;
  if (note) {
    booking.notes.push({ text: note, time: new Date().toISOString() });
    booking.timeline.push({ event: `Note added`, time: new Date().toISOString() });
  }
  booking.updatedAt = new Date().toISOString();
  res.json(booking);
});

// Delete booking
app.delete('/api/admin/bookings/:id', (req, res) => {
  const { auth } = req.headers;
  if (auth !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorised' });
  const idx = bookings.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  bookings.splice(idx, 1);
  res.json({ success: true });
});

// Stripe payment intent (deposit)
app.post('/api/create-payment-intent', async (req, res) => {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    // Demo mode — return mock client secret
    return res.json({
      clientSecret: 'demo_secret_' + uuidv4(),
      demo: true,
      message: 'Add STRIPE_SECRET_KEY to .env to enable real payments'
    });
  }
  try {
    const stripe = require('stripe')(stripeKey);
    const { amount, currency, bookingRef, description } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency || 'usd',
      metadata: { bookingRef, description },
      automatic_payment_methods: { enabled: true }
    });
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Seed demo data
function seedDemoData() {
  const demoBookings = [
    {
      id: uuidv4(), ref: 'AGA-DM7X2K',
      firstName: 'Thabo', lastName: 'Nkosi', email: 'thabo@example.com', phone: '+27 82 555 0101',
      services: ['dj'], eventDate: '2025-08-14', eventType: 'Corporate event',
      venue: 'The Venue, Sandton', attendance: '150 – 500', budget: 'R15k–R50k',
      notes: [], timeline: [{ event: 'Enquiry received', time: new Date(Date.now() - 86400000 * 2).toISOString() }],
      status: 'confirmed', paymentStatus: 'deposit_paid', depositAmount: 15000,
      assignedTo: 'JAYTEE', createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), updatedAt: new Date().toISOString()
    },
    {
      id: uuidv4(), ref: 'AGA-RQ9P3F',
      firstName: 'Amara', lastName: 'Diallo', email: 'amara@brandco.com', phone: '+27 71 555 0202',
      services: ['event', 'dj'], eventDate: '2025-09-06', eventType: 'Brand activation',
      venue: 'TBC – Cape Town Waterfront', attendance: '500 – 2000', budget: 'R50k–R150k',
      notes: [{ text: 'Client wants full Tier 3 production. Confirm crew availability.', time: new Date(Date.now() - 3600000).toISOString() }],
      timeline: [{ event: 'Enquiry received', time: new Date(Date.now() - 86400000).toISOString() }],
      status: 'proposal_sent', paymentStatus: 'unpaid', depositAmount: 0,
      assignedTo: 'JAYTEE', createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString()
    },
    {
      id: uuidv4(), ref: 'AGA-LK4W8N',
      firstName: 'Priya', lastName: 'Singh', email: 'priya@mediaco.io', phone: '+1 415 555 0303',
      services: ['licensing'], usageType: 'TV / Film sync',
      projectDesc: 'Afrobeats track for a 30-second TV commercial. Brand is a major SA telecoms company. Airing Q4 2025.',
      budget: 'R50k–R150k', notes: [],
      timeline: [{ event: 'Enquiry received', time: new Date(Date.now() - 7200000).toISOString() }],
      status: 'pending', paymentStatus: 'unpaid', depositAmount: 0,
      createdAt: new Date(Date.now() - 7200000).toISOString(), updatedAt: new Date().toISOString()
    },
    {
      id: uuidv4(), ref: 'AGA-BZ2T5M',
      firstName: 'Keanu', lastName: 'Williams', email: 'keanu@events.co.za', phone: '+27 83 555 0404',
      services: ['artist'], artistPref: 'Afro-house DJ / vocalist for headline slot',
      budget: 'R15k–R50k', notes: [],
      timeline: [{ event: 'Enquiry received', time: new Date(Date.now() - 1800000).toISOString() }],
      status: 'pending', paymentStatus: 'unpaid', depositAmount: 0,
      createdAt: new Date(Date.now() - 1800000).toISOString(), updatedAt: new Date().toISOString()
    },
    {
      id: uuidv4(), ref: 'AGA-XY7C1R',
      firstName: 'Nomsa', lastName: 'Dube', email: 'nomsa@gmail.com', phone: '+27 79 555 0505',
      services: ['dj'], eventDate: '2025-07-26', eventType: 'Private party',
      venue: 'Private residence, Joburg North', attendance: 'Under 50', budget: 'R5k–R15k',
      notes: [], timeline: [{ event: 'Enquiry received', time: new Date(Date.now() - 86400000 * 5).toISOString() }],
      status: 'completed', paymentStatus: 'paid_in_full', depositAmount: 8000,
      assignedTo: 'Team', createdAt: new Date(Date.now() - 86400000 * 5).toISOString(), updatedAt: new Date().toISOString()
    },
  ];
  bookings.push(...demoBookings);
}

seedDemoData();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AGA Booking Server running on http://localhost:${PORT}`));
