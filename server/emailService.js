const nodemailer = require('nodemailer');

// Versand über Azure Communication Services, falls konfiguriert (Produktion),
// sonst über SMTP (lokal). Ohne beides wird die Mail nur ins Log geschrieben.
let acsClient = null;
function getAcsClient() {
  if (!process.env.ACS_CONNECTION_STRING) return null;
  if (!acsClient) {
    const { EmailClient } = require('@azure/communication-email');
    acsClient = new EmailClient(process.env.ACS_CONNECTION_STRING);
  }
  return acsClient;
}

function createSmtpTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    requireTLS: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
}

async function sendMail({ to, subject, text }) {
  const acs = getAcsClient();
  if (acs) {
    if (!process.env.MAIL_FROM) throw new Error('MAIL_FROM fehlt');
    const poller = await acs.beginSend({
      senderAddress: process.env.MAIL_FROM,
      recipients: { to: [{ address: to }] },
      content: { subject, plainText: text },
    });
    const result = await poller.pollUntilDone();
    if (result.status !== 'Succeeded') {
      throw new Error(`Mailversand ${result.status}: ${result.error?.message || ''}`);
    }
    return;
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    await createSmtpTransport().sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
    });
    return;
  }
  console.warn(`[Mail nicht konfiguriert] an ${to}: ${subject}`);
}

async function sendResetEmail(toEmail, token, appBaseUrl) {
  const resetUrl = `${appBaseUrl.replace(/\/$/, '')}/reset-password?token=${token}`;

  const text =
    'Hallo,\n\n' +
    'du hast einen Passwort-Reset für dein PeerSkills-Lab-Konto angefordert.\n\n' +
    'Klicke auf den folgenden Link, um ein neues Passwort zu setzen:\n' +
    `${resetUrl}\n\n` +
    'Der Link ist 1 Stunde gültig und kann nur einmal verwendet werden.\n\n' +
    'Falls du keinen Reset angefordert hast, kannst du diese Mail ignorieren.\n\n' +
    'PeerSkills Lab';

  await sendMail({ to: toEmail, subject: 'Passwort zurücksetzen – PeerSkills Lab', text });
}

module.exports = { sendMail, sendResetEmail };
