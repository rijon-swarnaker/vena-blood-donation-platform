

import express from "express";
import { DonationController } from "./donation.controller.js";

const router = express.Router();

router.get('/', DonationController.getAllDonations);
router.get('/my-requests', DonationController.getMyDonationRequests);
router.get('/all-requests', DonationController.getAllDonationRequests);
router.get('/volunteer-overview', DonationController.getVolunteerOverview);
router.get('/admin-overview', DonationController.getAdminOverview);
router.get('/public-requests', DonationController.getPublicDonationRequests);
router.get('/network-impact', DonationController.getNetworkImpact);
router.patch('/:id/status', DonationController.updateDonationStatus);
router.get('/:id', DonationController.getDonationById);
router.patch('/:id/assign', DonationController.assignDonation);
router.delete('/:id', DonationController.deleteDonationRequest);
router.patch('/:id', DonationController.updateDonationRequest);
router.post('/', DonationController.createDonationRequest);

export const DonationRoutes = router;