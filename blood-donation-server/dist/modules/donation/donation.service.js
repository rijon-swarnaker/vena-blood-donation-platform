import { ObjectId } from "mongodb";
import { donationsCollection, } from "./donation.model.js";
import { UserCollection } from "../user/user.model.js";
const getAllDonations = async () => {
    const donations = donationsCollection.find().toArray();
    return donations;
};
const createDonationRequest = async (payload) => {
    const requester = await UserCollection.findOne({
        email: payload.requesterEmail,
    });
    if (!requester) {
        throw Object.assign(new Error("Requester not found"), { statusCode: 404 });
    }
    // Legacy users without a status field are treated as active.
    if (requester.status === "blocked") {
        throw Object.assign(new Error("Blocked users cannot create donation requests"), { statusCode: 403 });
    }
    const now = new Date();
    const newRequest = {
        ...payload,
        // Identity always comes from the stored user record, never trust the client copy.
        requesterId: requester._id.toString(),
        requesterName: requester.name,
        requesterEmail: requester.email,
        status: "pending",
        assignedDonorId: null,
        assignedDonorName: null,
        assignedDonorEmail: null,
        createdAt: now,
        updatedAt: now,
    };
    const result = await donationsCollection.insertOne(newRequest);
    const created = await donationsCollection.findOne({ _id: result.insertedId });
    if (!created) {
        throw Object.assign(new Error("Failed to create donation request"), {
            statusCode: 500,
        });
    }
    return created;
};
const getMyDonationRequests = async (requesterEmail, status, page, limit) => {
    const filter = status === "all"
        ? { requesterEmail }
        : { requesterEmail, status };
    const total = await donationsCollection.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const requests = await donationsCollection
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();
    const grouped = await donationsCollection
        .aggregate([
        { $match: { requesterEmail } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
        .toArray();
    const counts = {
        all: 0,
        pending: 0,
        inprogress: 0,
        done: 0,
        canceled: 0,
    };
    for (const row of grouped) {
        counts[row._id] = row.count;
        counts.all += row.count;
    }
    return { requests, total, page, limit, totalPages, counts };
};
const getDonationById = async (id) => {
    return donationsCollection.findOne({ _id: new ObjectId(id) });
};
export const DonationService = {
    getAllDonations,
    createDonationRequest,
    getMyDonationRequests,
    getDonationById,
};
