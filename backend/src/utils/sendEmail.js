import nodemailer from 'nodemailer';

const sendEmail = async (options) => {
  // If SMTP settings are default/placeholder, log email to console and succeed
  if (
    !process.env.SMTP_HOST || 
    process.env.SMTP_HOST.includes('placeholder') || 
    process.env.SMTP_USER.includes('placeholder')
  ) {
    console.log('\n--- EMAIL SENT (MOCK) ---');
    console.log(`To: ${options.email}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Body: ${options.message}`);
    console.log('-------------------------\n');
    return { mock: true, message: 'Email printed to console due to placeholder configuration' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const message = {
    from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html || `<p>${options.message}</p>`,
  };

  const info = await transporter.sendMail(message);
  console.log(`Message sent: ${info.messageId}`);
  return info;
};

export default sendEmail;
