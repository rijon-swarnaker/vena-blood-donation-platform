import { DonationService } from "./donation.service.js";
import { BLOOD_GROUPS, BLOOD_REQUEST_STATUS, } from "./donation.model.js";
const getAllDonations = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            message: "Donations retrieved successfully",
            data: await DonationService.getAllDonations(),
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
const getMyDonationRequests = async (req, res, next) => {
    try {
        const requesterEmail = String(req.query.requesterEmail ?? "").trim();
        if (!requesterEmail) {
            res.status(400).json({
                success: false,
                message: "requesterEmail query parameter is required",
            });
            return;
        }
        const rawStatus = String(req.query.status ?? "all");
        const status = rawStatus === "all" ||
            BLOOD_REQUEST_STATUS.includes(rawStatus)
            ? rawStatus
            : "all";
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "5"), 10) || 5));
        const data = await DonationService.getMyDonationRequests(requesterEmail, status, page, limit);
        res.status(200).json({
            success: true,
            message: "My donation requests retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
const getDonationById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!/^[a-f\d]{24}$/i.test(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request id",
            });
            return;
        }
        const donation = await DonationService.getDonationById(id);
        if (!donation) {
            res.status(404).json({
                success: false,
                message: "Donation request not found",
            });
            return;
        }
        res.status(200).json({
            success: true,
            message: "Donation request retrieved successfully",
            data: donation,
        });
    }
    catch (error) {
        next(error);
    }
};
const assignDonation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const donorEmail = req.body?.donorEmail?.trim() ?? "";
        if (!/^[a-f\d]{24}$/i.test(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request id",
            });
            return;
        }
        if (!donorEmail) {
            res.status(400).json({
                success: false,
                message: "donorEmail is required",
            });
            return;
        }
        const updated = await DonationService.assignDonor(id, donorEmail);
        res.status(200).json({
            success: true,
            message: "Donation request confirmed successfully",
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
};
const deleteDonationRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const requesterEmail = req.body?.requesterEmail?.trim() ?? "";
        if (!/^[a-f\d]{24}$/i.test(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request id",
            });
            return;
        }
        if (!requesterEmail) {
            res.status(400).json({
                success: false,
                message: "requesterEmail is required",
            });
            return;
        }
        await DonationService.deleteDonationRequest(id, requesterEmail);
        res.status(200).json({
            success: true,
            message: "Donation request deleted successfully",
            data: null,
        });
    }
    catch (error) {
        next(error);
    }
};
const EDITABLE_FIELDS = [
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
const updateDonationRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const requesterEmail = req.body?.requesterEmail?.trim() ?? "";
        if (!/^[a-f\d]{24}$/i.test(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request id",
            });
            return;
        }
        if (!requesterEmail) {
            res.status(400).json({
                success: false,
                message: "requesterEmail is required",
            });
            return;
        }
        const payload = {};
        for (const field of EDITABLE_FIELDS) {
            const value = req.body?.[field];
            if (typeof value === "string" && value.trim() !== "") {
                payload[field] = value.trim();
            }
        }
        if (Object.keys(payload).length === 0) {
            res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
            return;
        }
        if (payload.bloodGroup !== undefined &&
            !BLOOD_GROUPS.includes(payload.bloodGroup)) {
            res.status(400).json({
                success: false,
                message: "Invalid blood group",
            });
            return;
        }
        const updated = await DonationService.updateDonationRequest(id, requesterEmail, payload);
        res.status(200).json({
            success: true,
            message: "Donation request updated successfully",
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
};
const getAllDonationRequests = async (req, res, next) => {
    try {
        const rawStatus = String(req.query.status ?? "all");
        const status = rawStatus === "all" ||
            BLOOD_REQUEST_STATUS.includes(rawStatus)
            ? rawStatus
            : "all";
        const search = String(req.query.search ?? "");
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "5"), 10) || 5));
        const data = await DonationService.getAllDonationRequests({
            status,
            search,
            page,
            limit,
        });
        res.status(200).json({
            success: true,
            message: "All donation requests retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
const updateDonationStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const updaterEmail = req.body?.updaterEmail?.trim() ?? "";
        const status = req.body?.status ?? "";
        if (!/^[a-f\d]{24}$/i.test(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request id",
            });
            return;
        }
        if (!updaterEmail) {
            res.status(400).json({
                success: false,
                message: "updaterEmail is required",
            });
            return;
        }
        if (!BLOOD_REQUEST_STATUS.includes(status)) {
            res.status(400).json({
                success: false,
                message: "Invalid donation request status",
            });
            return;
        }
        const updated = await DonationService.updateDonationStatus(id, updaterEmail, status);
        res.status(200).json({
            success: true,
            message: "Donation request status updated successfully",
            data: updated,
        });
    }
    catch (error) {
        next(error);
    }
};
const getVolunteerOverview = async (req, res, next) => {
    try {
        const data = await DonationService.getVolunteerOverview();
        res.status(200).json({
            success: true,
            message: "Volunteer overview retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
const getAdminOverview = async (req, res, next) => {
    try {
        const data = await DonationService.getAdminOverview();
        res.status(200).json({
            success: true,
            message: "Admin overview retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
const getPublicDonationRequests = async (req, res, next) => {
    try {
        const sort = req.query.sort === "latest" ? "latest" : "soonest";
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "6"), 10) || 6));
        const data = await DonationService.getPublicDonationRequests({
            search: String(req.query.search ?? ""),
            bloodGroup: String(req.query.bloodGroup ?? ""),
            district: String(req.query.district ?? ""),
            upazila: String(req.query.upazila ?? ""),
            date: String(req.query.date ?? ""),
            sort,
            page,
            limit,
        });
        res.status(200).json({
            success: true,
            message: "Public donation requests retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
const getNetworkImpact = async (req, res, next) => {
    try {
        const data = await DonationService.getNetworkImpactStats();
        res.status(200).json({
            success: true,
            message: "Network impact retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
export const DonationController = {
    getAllDonations,
    createDonationRequest,
    getMyDonationRequests,
    getDonationById,
    assignDonation,
    deleteDonationRequest,
    updateDonationRequest,
    getAllDonationRequests,
    updateDonationStatus,
    getVolunteerOverview,
    getAdminOverview,
    getPublicDonationRequests,
    getNetworkImpact,
};
