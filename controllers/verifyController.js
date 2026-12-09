import jwt from "jsonwebtoken"
import { Users } from "../models/index.js"
import { sendMail, baseUrl } from "../email/mailer.js"
import { verifyEmailTemplate } from "../email/templates.js"

const PURPOSE = "verify-email"
const RESEND_COOLDOWN_MS = 60 * 1000
const lastSent = new Map() 

const langOf = (req) => (req.cookies?.lang === "en" ? "en" : "ru")

export async function sendVerificationEmail(user, req) {
	try {
		const token = jwt.sign(
			{ userId: user.id, email: user.email, purpose: PURPOSE },
			process.env.JWT_SECRET,
			{ expiresIn: "24h" }
		)
		const url = `${baseUrl(req)}/verify-email?token=${token}`
		const mail = verifyEmailTemplate({ username: user.username, url, lang: langOf(req) })
		await sendMail({ to: user.email, ...mail })
		lastSent.set(user.id, Date.now())
		return true
	} catch (err) {
		console.error("sendVerificationEmail failed:", err.message)
		return false
	}
}

export const resendVerification = async (req, res) => {
	try {
		const user = await Users.findByPk(req.userId)
		if (!user) return res.status(404).json({ message: "User not found" })
		if (user.isVerified) return res.status(409).json({ message: "Email already verified" })

		const wait = RESEND_COOLDOWN_MS - (Date.now() - (lastSent.get(user.id) || 0))
		if (wait > 0) {
			return res.status(429).json({ message: `Try again in ${Math.ceil(wait / 1000)} s` })
		}

		const ok = await sendVerificationEmail(user, req)
		if (!ok) return res.status(502).json({ message: "Could not send email" })
		res.json({ message: "Verification email sent" })
	} catch (err) {
		console.error(err)
		res.status(500).json({ message: "Internal server error" })
	}
}

export const verifyEmail = async (req, res) => {
	const render = (status) => res.render("verify", { status, currentLang: res.locals.currentLang || "ru" })

	try {
		let payload
		try {
			payload = jwt.verify(String(req.query.token || ""), process.env.JWT_SECRET)
		} catch (err) {
			return render(err.name === "TokenExpiredError" ? "expired" : "invalid")
		}
		if (payload.purpose !== PURPOSE) return render("invalid")

		const user = await Users.findByPk(payload.userId)
		if (!user || user.email !== payload.email) return render("invalid")

		if (!user.isVerified) await user.update({ isVerified: true })
		render("ok")
	} catch (err) {
		console.error(err)
		res.status(500).send("Server error")
	}
}