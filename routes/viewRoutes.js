import { Router } from "express"
import pageAuth from "../middlewares/pageAuth.js"
import { renderLogin, renderRegister, renderDashboard, renderLobby, renderProfile } from "../controllers/viewController.js"
import { renderTeams, renderTeam } from "../controllers/teamViewController.js"
import { renderTournaments, renderTournament } from "../controllers/tournamentViewController.js"
import { verifyEmail } from "../controllers/verifyController.js"

const router = Router()

router.get("/lang/:code", (req, res) => {
	const { code } = req.params
	const SUPPORTED_LANGS = ["ru", "en"]

	if (SUPPORTED_LANGS.includes(code)) {
		res.cookie("lang", code, {
			maxAge: 365 * 24 * 60 * 60 * 1000,
			httpOnly: false,
		})
	}

	const redirectTo = req.headers.referer || "/dashboard"
	res.redirect(redirectTo)
})

router.get("/dashboard", pageAuth, renderDashboard)
router.get("/login", renderLogin)
router.get("/register", renderRegister)
router.get("/lobby/:matchId", pageAuth, renderLobby)
router.get("/profile", pageAuth, renderProfile)
router.get("/teams", pageAuth, renderTeams)
router.get("/teams/:teamId", pageAuth, renderTeam)
router.get("/tournaments", pageAuth, renderTournaments)
router.get("/tournaments/:tournamentId", pageAuth, renderTournament)
router.get("/verify-email", verifyEmail)

export default router