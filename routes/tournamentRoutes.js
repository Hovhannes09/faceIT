import { Router } from "express"
import {
	createTournament,
	deleteTournament,
	registerTeam,
	unregisterTeam,
	startTournament,
	reportMatchResult,
} from "../controllers/tournamentController.js"
import authorization from "../middlewares/authMiddleware.js"
import validate from "../middlewares/validate.js"
import { createTournamentSchema, matchResultSchema } from "../validators/tournamentValidator.js"

const router = Router()

router.use(authorization)

router.post("/", validate(createTournamentSchema), createTournament) 
router.delete("/:id", deleteTournament) 
router.post("/:id/register", registerTeam) 
router.delete("/:id/register", unregisterTeam) 
router.post("/:id/start", startTournament) 
router.post("/:id/matches/:matchId/result", validate(matchResultSchema), reportMatchResult)

export default router