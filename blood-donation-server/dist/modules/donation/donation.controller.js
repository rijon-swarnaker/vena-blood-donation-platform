import { DonationService } from "./donation.service.js";
import { BLOOD_GROUPS, } from "./donation.model.js";
const getAllDonations = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            message: "Donations retrieved successfully",
            data: await DonationService.getAllDonations()
        });
    }
    catch (error) {
        next(error);
    }
};
const REQUIRED_FIELDS = [
    "requesterId",
    "requesterName",
    "requesterEmail",
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "fullAddress",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
];
const createDonationRequest = async (req, res, next) => {
    try {
        const body = req.body ?? {};
        const missing = REQUIRED_FIELDS.filter((field) => {
            const value = body[field];
            return typeof value !== "string" || value.trim() === "";
        });
        if (missing.length > 0) {
            res.status(400).json({
                success: false,
                message: `Missing required fields: ${missing.join(", ")}`,
            });
            return;
        }
        if (!BLOOD_GROUPS.includes(body.bloodGroup)) {
            res.status(400).json({
                success: false,
                message: "Invalid blood group",
            });
            return;
        }
        const payload = {
            requesterId: body.requesterId.trim(),
            requesterName: body.requesterName.trim(),
            requesterEmail: body.requesterEmail.trim(),
            recipientName: body.recipientName.trim(),
            recipientDistrict: body.recipientDistrict.trim(),
            recipientUpazila: body.recipientUpazila.trim(),
            hospitalName: body.hospitalName.trim(),
            fullAddress: body.fullAddress.trim(),
            bloodGroup: body.bloodGroup,
            donationDate: body.donationDate.trim(),
            donationTime: body.donationTime.trim(),
            requestMessage: body.requestMessage.trim(),
        };
        const created = await DonationService.createDonationRequest(payload);
        res.status(201).json({
            success: true,
            message: "Donation request created successfully",
            data: created,
        });
    }
    catch (error) {
        next(error);
    }
};
export const DonationController = {
    getAllDonations,
    createDonationRequest,
};
