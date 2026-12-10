import { Router } from "express"
import {
	startSteam,
	steamCallback,
	renderSteamComplete,
	steamRegister,
	unlinkSteam,
} from "../controllers/steamController.js"
import authorization from "../middlewares/authMiddleware.js"

const router = Router()

router.get("/auth/steam", startSteam)
router.get("/auth/steam/callback", steamCallback)
router.get("/steam/complete", renderSteamComplete)

router.post("/api/steam/register", steamRegister)
router.delete("/api/steam/unlink", authorization, unlinkSteam)

export default router