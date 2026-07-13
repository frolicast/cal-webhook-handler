require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const app = express();
app.use(cors());
app.use(express.json());

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const CAL_WEBHOOK_SECRET = process.env.CAL_WEBHOOK_SECRET;
const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL;
const PORT = process.env.PORT || 3000;

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD
  }
});

function verifySignature(payload, signature) {
  if (!signature || !CAL_WEBHOOK_SECRET) return false;
  const expected = crypto.createHmac('sha256', CAL_WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature || ''),
    Buffer.from(expected)
  );
}

function transformPayload(body) {
  const booking = body.booking || body;
  return {
    booking_id: booking.uid || '',
    event_title: booking.title || '',
    status: body.eventType === 'BOOKING_CREATED' ? 'created' :
            body.eventType === 'BOOKING_RESCHEDULED' ? 'rescheduled' : 'canceled',
    client_name: booking.attendees?.[0]?.name || '',
    client_email: booking.attendees?.[0]?.email?.toLowerCase() || '',
    client_phone: booking.attendees?.[0]?.phoneNumber || '',
    host_name: booking.host?.name || '',
    host_email: booking.host?.email?.toLowerCase() || '',
    start_time: booking.startTime || '',
    end_time: booking.endTime || '',
    event_type: booking.eventType?.slug || '',
    location: booking.location || '',
    description: booking.description || '',
    custom_answers: booking.responses || {},
    cancellation_reason: booking.cancellationReason || '',
    reschedule_reason: booking.rescheduleReason || '',
    payment_status: booking.payment?.status || '',
    created_at: booking.createdAt || new Date().toISOString(),
    updated_at: booking.updatedAt || new Date().toISOString()
  };
}

async function supabaseQuery(table, method, data = null, query = '') {
  const url = `${SUPABASE_URL}/rest/v1/${table}${query}`;
  const options = {
    method,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json'
    }
  };
  if (data) options.body = JSON.stringify(data);
  const response = await fetch(url, options);
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Supabase error: ${err}`);
  }
  return response.json();
}

async function sendEmail(subject, htmlBody) {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !NOTIFICATION_EMAIL) return;
  try {
    await transporter.sendMail({
      from: GMAIL_USER,
      to: NOTIFICATION_EMAIL,
      subject: subject,
      html: htmlBody
    });
    console.log('Email sent successfully');
  } catch (err) {
    console.error('Email error:', err.message);
  }
}

app.post('/webhook/cal', async (req, res) => {
  try {
    const signature = req.headers['x-cal-signature-256'];
    if (CAL_WEBHOOK_SECRET && !verifySignature(req.body, signature)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const eventType = req.body.eventType;
    const data = transformPayload(req.body);

    const existing = await supabaseQuery('bookings', 'GET', null,
      `?booking_id=eq.${data.booking_id}&select=*`);

    if (existing && existing.length > 0) {
      await supabaseQuery('bookings', 'PATCH', data,
        `?booking_id=eq.${data.booking_id}`);
    } else {
      await supabaseQuery('bookings', 'POST', data);
    }

    await supabaseQuery('booking_activity', 'POST', {
      booking_id: data.booking_id,
      event_type: eventType,
      details: data
    });

    const emoji = eventType === 'BOOKING_CREATED' ? '📅' :
                  eventType === 'BOOKING_RESCHEDULED' ? '🔄' : '❌';
    const subject = `${emoji} Cal.com Booking ${eventType}`;
    const htmlBody = `
      <h2>${eventType}</h2>
      <p><strong>Title:</strong> ${data.event_title}</p>
      <p><strong>Client:</strong> ${data.client_name}</p>
      <p><strong>Email:</strong> ${data.client_email}</p>
      <p><strong>Time:</strong> ${data.start_time}</p>
      <p><strong>Status:</strong> ${data.status}</p>
      ${data.cancellation_reason ? `<p><strong>Cancellation Reason:</strong> ${data.cancellation_reason}</p>` : ''}
      ${data.reschedule_reason ? `<p><strong>Reschedule Reason:</strong> ${data.reschedule_reason}</p>` : ''}
    `;
    await sendEmail(subject, htmlBody);

    res.json({ success: true, booking_id: data.booking_id });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/bookings', async (req, res) => {
  try {
    const bookings = await supabaseQuery('bookings', 'GET');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
