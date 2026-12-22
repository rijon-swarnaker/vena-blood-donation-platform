import express from "express";
import { DonationController } from "./donation.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";

const router = express.Router();

// Public endpoints (no auth) — specific paths before /:id
router.get('/', DonationController.getAllDonations);
router.get('/public-requests', DonationController.getPublicDonationRequests);
router.get('/network-impact', DonationController.getNetworkImpact);

// Authenticated endpoints (any role)
router.get('/my-requests', requireAuth, DonationController.getMyDonationRequests);
router.get('/volunteer-overview', requireAuth, requireRole("volunteer", "admin"), DonationController.getVolunteerOverview);
router.get('/admin-overview', requireAuth, requireRole("admin"), DonationController.getAdminOverview);
router.get('/all-requests', requireAuth, requireRole("volunteer", "admin"), DonationController.getAllDonationRequests);

// Role-restricted endpoints
router.post('/', requireAuth, requireRole("donor"), DonationController.createDonationRequest);
router.patch('/:id/status', requireAuth, requireRole("volunteer", "admin"), DonationController.updateDonationStatus);

// Parameterized endpoints last (specific paths above must win over /:id)
router.get('/:id', requireAuth, DonationController.getDonationById);
router.patch('/:id/assign', requireAuth, DonationController.assignDonation);
router.patch('/:id', requireAuth, DonationController.updateDonationRequest);
router.delete('/:id', requireAuth, DonationController.deleteDonationRequest);

export const DonationRoutes = router;
