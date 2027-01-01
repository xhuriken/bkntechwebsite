/** Compose et envoie le mail. Le texte brut est relu par le programme de tri : ne pas changer son format. */
import nodemailer from 'nodemailer';
import { renderHtml } from './mailHtml.js';

const US = 'contact@bkntech.fr';

export function composeMail({ name, email, subject, message }, turnstile, env = process.env) {
  return {
    from: { name, address: env.SMTP_USER || US },
    replyTo: { name: '', address: email },
    to: env.SMTP_TO || US,
    subject: `[BKN Tech - Contact] ${subject}`,
    headers: { 'X-Bkn-Controle': `turnstile=${turnstile}` },
    text: `Nouveau message de contact BKN Tech :\n\nNom : ${name}\nEmail : ${email}\nSujet : ${subject}\n\nMessage :\n${message}`,
    html: renderHtml({ name, email, subject, message }),
  };
}

export async function sendMail(mail, env = process.env) {
  if (!env.SMTP_PASS) throw new Error('SMTP_PASS manquant');
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST || 'ssl0.ovh.net',
    port: parseInt(env.SMTP_PORT || '465', 10),
    secure: env.SMTP_SECURE !== 'false',
    auth: { user: env.SMTP_USER || US, pass: env.SMTP_PASS },
  });
  await transporter.sendMail(mail);
}
