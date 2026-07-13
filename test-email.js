require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});

async function testEmail() {
  try {
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: process.env.NOTIFICATION_EMAIL,
      subject: 'Test: Cal.com Automation',
      html: '<h2>Email Test Successful!</h2><p>Your Cal.com automation is working.</p>'
    });
    console.log('Email sent successfully!');
  } catch (err) {
    console.error('Email error:', err.message);
  }
}

testEmail();
