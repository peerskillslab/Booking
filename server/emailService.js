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
  // Texte sind unter Admin → Mails änderbar (siteSettings.js)
  const { getEmailTemplates, fillTemplate } = require('./siteSettings');
  const t = await getEmailTemplates();
  let text = fillTemplate(t.resetBody, { Link: resetUrl });
  // Ohne {Link} in der Vorlage wäre die Mail nutzlos: Link sicherheitshalber anhängen
  if (!text.includes(resetUrl)) text += `\n\n${resetUrl}`;
  await sendMail({ to: toEmail, subject: fillTemplate(t.resetSubject, {}), text });
}

module.exports = { sendMail, sendResetEmail };
