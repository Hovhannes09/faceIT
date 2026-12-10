import crypto from "crypto"
import jwt from "jsonwebtoken"
import joi from "joi"
import md5 from "md5"
import { Users } from "../models/index.js"
import { baseUrl } from "../email/mailer.js"
import { sendVerificationEmail } from "./verifyController.js"
import { buildSteamLoginUrl, verifySteamAssertion, fetchSteamPersona } from "../utils/steamOpenId.js"

const FLOW_COOKIE = "steam_flow" 
const SIGNUP_COOKIE = "steam_signup" 

const cookieOptions = (maxAgeMs) => ({
	httpOnly: true,
	sameSite: "lax", 
	secure: process.env.NODE_ENV === "production",
	maxAge: maxAgeMs,
})

function readCookieJwt(req, name) {
	try {
		return jwt.verify(req.cookies?.[name] || "", process.env.JWT_SECRET)
	} catch {
		return null
	}
}

function startSession(res, user) {
	const token = jwt.sign({ userId: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
		expiresIn: "24h",
	})
	res.cookie("token", token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: "lax" })
	return token
}

export const startSteam = (req, res) => {
	const intent = req.query.intent === "link" ? "link" : "login"
	let userId = null

	if (intent === "link") {
		const session = readCookieJwt(req, "token")
		if (!session?.userId) return res.redirect("/login")
		userId = session.userId
	}

	const state = crypto.randomBytes(16).toString("hex")
	const flow = jwt.sign({ state, intent, userId }, process.env.JWT_SECRET, { expiresIn: "10m" })
	res.cookie(FLOW_COOKIE, flow, cookieOptions(10 * 60 * 1000))

	const { url } = buildSteamLoginUrl(baseUrl(req), state)
	res.redirect(url)
}

export const steamCallback = async (req, res) => {
	try {
		const flow = readCookieJwt(req, FLOW_COOKIE)
		res.clearCookie(FLOW_COOKIE)

		const url = new URL(req.originalUrl, baseUrl(req))
		const state = url.searchParams.get("state")
		if (!flow || !state || flow.state !== state) return res.redirect("/login?steam=failed")

		const expectedReturnTo = `${baseUrl(req)}/auth/steam/callback?state=${state}`
		const steamId = await verifySteamAssertion(url.searchParams, expectedReturnTo)
		if (!steamId) return res.redirect("/login?steam=failed")

		const owner = await Users.findOne({ where: { steamId } })

		if (flow.intent === "link") {
			const me = await Users.findByPk(flow.userId)
			if (!me) return res.redirect("/login")
			if (owner && owner.id !== me.id) return res.redirect("/profile?steam=taken")
			await me.update({ steamId })
			return res.redirect("/profile?steam=linked")
		}

		if (owner) {
			startSession(res, owner)
			return res.redirect("/dashboard")
		}

		const signup = jwt.sign({ steamId, purpose: "steam-signup" }, process.env.JWT_SECRET, { expiresIn: "15m" })
		res.cookie(SIGNUP_COOKIE, signup, cookieOptions(15 * 60 * 1000))
		res.redirect("/steam/complete")
	} catch (err) {
		console.error("steamCallback:", err)
		res.redirect("/login?steam=failed")
	}
}

export const renderSteamComplete = async (req, res) => {
	const signup = readCookieJwt(req, SIGNUP_COOKIE)
	if (signup?.purpose !== "steam-signup") return res.redirect("/login")

	res.render("steam-complete", {
		currentLang: res.locals.currentLang || "ru",
		steamId: signup.steamId,
		suggestedUsername: await fetchSteamPersona(signup.steamId),
	})
}

const steamRegisterSchema = joi.object({
	username: joi.string().min(3).max(30).required(),
	email: joi.string().email().required(),
	password: joi.string().min(6).required(),
	fullName: joi.string().min(3).max(50).required(),
})

export const steamRegister = async (req, res) => {
	try {
		const signup = readCookieJwt(req, SIGNUP_COOKIE)
		if (signup?.purpose !== "steam-signup") {
			return res.status(401).json({ error: "Steam session expired, sign in with Steam again" })
		}

		const { error, value } = steamRegisterSchema.validate(req.body)
		if (error) return res.status(400).json({ error: error.details[0].message })

		if (await Users.findOne({ where: { steamId: signup.steamId } })) {
			return res.status(409).json({ error: "This Steam account is already registered" })
		}
		if (await Users.findOne({ where: { email: value.email } })) {
			return res.status(400).json({ error: "Email already exists" })
		}
		if (await Users.findOne({ where: { username: value.username } })) {
			return res.status(400).json({ error: "Username already taken" })
		}

		const user = await Users.create({
			username: value.username,
			email: value.email,
			password: md5(value.password),
			fullName: value.fullName,
			role: "user",
			isVerified: false,
			steamId: signup.steamId,
		})

		sendVerificationEmail(user, req) // в фоне
		res.clearCookie(SIGNUP_COOKIE)
		const token = startSession(res, user)
		res.status(201).json({ message: "Registered", token })
	} catch (err) {
		console.error(err)
		res.status(500).json({ error: "Internal server error" })
	}
}

export const unlinkSteam = async (req, res) => {
	try {
		const user = await Users.findByPk(req.userId)
		if (!user) return res.status(404).json({ message: "User not found" })
		await user.update({ steamId: null })
		res.json({ message: "Steam unlinked" })
	} catch (err) {
		console.error(err)
		res.status(500).json({ message: "Internal server error" })
	}
}