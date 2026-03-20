const nodemailer = require('nodemailer')
const logger     = require('../utils/logger')

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.sendgrid.net',
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

const FROM    = process.env.FROM_EMAIL || 'noreply@homehive.app'
const CLIENT  = process.env.CLIENT_URL || 'http://localhost:5173'
const ACCENT  = '#d97706'
const BASE    = `font-family:'DM Sans',system-ui,sans-serif;color:#1e1c18;line-height:1.6;max-width:560px;margin:0 auto;padding:32px;`

async function send(to, subject, html) {
  if (!process.env.SMTP_USER) {
    logger.info(`[Email] Skipped (no SMTP configured) → ${to}: ${subject}`)
    return
  }
  try {
    await transporter.sendMail({ from: `"HomeHive 🐝" <${FROM}>`, to, subject, html })
    logger.info(`[Email] Sent → ${to}: ${subject}`)
  } catch (e) {
    logger.warn(`[Email] Failed → ${to}: ${e.message}`)
  }
}

async function sendWelcome(user, family) {
  await send(user.email, `Welcome to HomeHive, ${user.firstName}! 🐝`, `
    <div style="${BASE}">
      <h1 style="color:${ACCENT};font-family:serif">🐝 Welcome to HomeHive!</h1>
      <p>Hi <strong>${user.firstName}</strong>,</p>
      <p>Your family hive <strong>${family.name}</strong> is ready and waiting.</p>
      <p>Share this invite code with your family:</p>
      <div style="background:#fef3c7;border-radius:10px;padding:14px 20px;margin:16px 0;font-family:monospace;font-size:16px;text-align:center;letter-spacing:2px">
        ${family.inviteCode}
      </div>
      <a href="${CLIENT}/dashboard" style="display:inline-block;padding:12px 28px;background:${ACCENT};color:#fff;border-radius:10px;text-decoration:none;font-weight:600;margin-top:8px">
        Open Dashboard →
      </a>
      <p style="margin-top:32px;color:#888;font-size:13px">The HomeHive Team 🐝</p>
    </div>`)
}

async function sendPasswordReset(user, token) {
  const link = `${CLIENT}/reset-password?token=${token}`
  await send(user.email, 'Reset your HomeHive password', `
    <div style="${BASE}">
      <h2 style="font-family:serif">Password reset request</h2>
      <p>Hi <strong>${user.firstName}</strong>, click below to reset your HomeHive password.</p>
      <p style="color:#888;font-size:13px">This link expires in 1 hour.</p>
      <a href="${link}" style="display:inline-block;padding:12px 28px;background:${ACCENT};color:#fff;border-radius:10px;text-decoration:none;font-weight:600;margin:16px 0">
        Reset Password →
      </a>
      <p style="color:#888;font-size:12px;margin-top:24px">If you didn't request this, you can safely ignore this email.</p>
    </div>`)
}

async function sendNotification(email, name, title, body) {
  await send(email, title, `
    <div style="${BASE}">
      <p>Hi <strong>${name}</strong>,</p>
      <div style="background:#fef9ee;border-left:4px solid ${ACCENT};padding:14px 18px;border-radius:0 10px 10px 0;margin:16px 0">
        <p style="font-weight:600;margin:0 0 4px">${title}</p>
        <p style="margin:0;color:#555">${body}</p>
      </div>
      <a href="${CLIENT}" style="font-size:13px;color:${ACCENT};text-decoration:none">Open HomeHive →</a>
    </div>`)
}

module.exports = { sendWelcome, sendPasswordReset, sendNotification }
