import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

function getTransporter() {
  if (!env.isSmtpConfigured) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      connectionTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return cachedTransporter;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function buildPixelItEmailHtml({ badge, title, greeting, bodyLines = [], highlightLabel, highlightValue, footerNote }) {
  const paragraphs = bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 14px;color:#d4d4d8;font-size:14px;line-height:1.6;">${escapeHtml(line)}</p>`
    )
    .join('');

  const highlightBlock = highlightValue
    ? `<div style="margin:20px 0;padding:16px 18px;border-radius:14px;background:#111118;border:1px solid #27273a;">
         <div style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:#a5b4fc;font-family:monospace;margin-bottom:6px;">${escapeHtml(highlightLabel || 'Reference')}</div>
         <div style="font-size:20px;font-weight:700;color:#ffffff;font-family:monospace;letter-spacing:0.06em;">${escapeHtml(highlightValue)}</div>
       </div>`
    : '';

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#030305;font-family:'Plus Jakarta Sans',Inter,Arial,sans-serif;color:#f4f4f5;">
    <div style="max-width:560px;margin:0 auto;border-radius:20px;background:#09090f;border:1px solid #27273a;overflow:hidden;">
      <div style="padding:20px 26px;background:linear-gradient(135deg,rgba(99,102,241,0.22),rgba(168,85,247,0.16),rgba(236,72,153,0.08));border-bottom:1px solid #27273a;">
        <div style="font-size:13px;font-weight:800;letter-spacing:0.14em;color:#ffffff;font-family:monospace;">PIXELIT <span style="color:#a5b4fc;">RECRUITMENTS</span></div>
        <div style="margin-top:8px;display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(99,102,241,0.16);border:1px solid rgba(129,140,248,0.35);color:#c7d2fe;font-size:10px;font-family:monospace;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(badge || 'Update')}</div>
      </div>
      <div style="padding:26px;">
        <h1 style="margin:0 0 14px;font-size:20px;font-weight:800;color:#ffffff;line-height:1.25;">${escapeHtml(title)}</h1>
        ${greeting ? `<p style="margin:0 0 14px;color:#e4e4e7;font-size:14px;">${escapeHtml(greeting)}</p>` : ''}
        ${paragraphs}
        ${highlightBlock}
        <p style="margin:20px 0 0;color:#71717a;font-size:12px;line-height:1.5;">${escapeHtml(footerNote || 'Questions? Reach out to pixelitkalasalingam@gmail.com.')}</p>
      </div>
      <div style="padding:14px 26px;border-top:1px solid #181825;color:#52525b;font-size:11px;font-family:monospace;">
        © PixelIT • Kalasalingam Academy of Research and Education, Virudhunagar
      </div>
    </div>
  </body>
</html>`;
}

export async function sendMail({ to, subject, html, text }) {
  const transporter = getTransporter();
  if (!transporter) {
    return { skipped: true, reason: 'SMTP not configured' };
  }

  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });

  return { skipped: false, messageId: info.messageId };
}
