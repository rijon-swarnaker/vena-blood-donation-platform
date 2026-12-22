import express from "express";
import { FundController } from "./fund.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";

const router = express.Router();

router.get('/contributions', requireAuth, FundController.getFundContributions);
router.get('/', requireAuth, requireRole("admin"), FundController.getAllFunds);
// Create Stripe Checkout Session
router.post(
  "/create-checkout-session",
    requireAuth,
  FundController.createCheckoutSession
);

export const FundsRoutes = router;
