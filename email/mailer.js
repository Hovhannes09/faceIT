import nodemailer from "nodemailer"

let transporter = null

function getTransporter() {
	if (transporter) return transporter
	const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env
	if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null

	const port = Number(SMTP_PORT) || 465
	transporter = nodemailer.createTransport({
		host: SMTP_HOST,
		port,
		secure: port === 465,
		auth: { user: SMTP_USER, pass: SMTP_PASS },
	})
	return transporter
}

export async function sendMail({ to, subject, html, text }) {
	const tr = getTransporter()

	if (!tr) {
		console.log(`\n📧 [mail not configured — printed instead]\nTo: ${to}\nSubject: ${subject}\n${text}\n`)
		return { skipped: true }
	}

	const info = await tr.sendMail({
		from: process.env.MAIL_FROM || process.env.SMTP_USER,
		to,
		subject,
		text,
		html,
	})
	console.log(`📧 Email sent to ${to}: ${info.messageId}`)
	return info
}

export function baseUrl(req) {
	if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "")
	return `${req.protocol}://${req.get("host")}`
}