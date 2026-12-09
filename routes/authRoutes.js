import { Router } from "express"

import { changePassword, login, logout, register } from "../controllers/authController.js"
import authorization from "../middlewares/authMiddleware.js"
import { resendVerification } from "../controllers/verifyController.js"

const router = new Router()

router.post("/register", register)
router.post("/login", login)
router.post("/logout", logout)
router.put("/change-password", authorization, changePassword)
router.post("/resend-verification", authorization, resendVerification)

export default router