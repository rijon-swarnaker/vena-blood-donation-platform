

import express from "express";
import { DonationController } from "./donation.controller.js";

const router = express.Router();

router.get('/', DonationController.getAllDonations);

export const DonationRoutes = router;