import { ObjectId } from "mongodb";
import { donationsCollection, } from "./donation.model.js";
import { UserCollection } from "../user/user.model.js";
import { fundsCollection } from "../fund/fund.model.js";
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
        assignedDonorImage: null,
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
const assignDonor = async (id, donorEmail) => {
    const donor = await UserCollection.findOne({ email: donorEmail });
    if (!donor) {
        throw Object.assign(new Error("Donor not found"), { statusCode: 404 });
    }
    if (donor.status === "blocked") {
        throw Object.assign(new Error("Blocked users cannot confirm donation requests"), { statusCode: 403 });
    }
    // Any signed-in role (donor, volunteer, admin) may confirm; blocked users may not.
    // Atomic single-claim: only one concurrent update can win the pending -> inprogress transition.
    const updated = await donationsCollection.findOneAndUpdate({ _id: new ObjectId(id), status: "pending" }, {
        $set: {
            assignedDonorId: donor._id.toString(),
            assignedDonorName: donor.name,
            assignedDonorEmail: donor.email,
            assignedDonorImage: donor.image ?? null,
            status: "inprogress",
            updatedAt: new Date(),
        },
    }, { returnDocument: "after" });
    if (!updated) {
        const existing = await donationsCollection.findOne({
            _id: new ObjectId(id),
        });
        if (!existing) {
            throw Object.assign(new Error("Donation request not found"), {
                statusCode: 404,
            });
        }
        throw Object.assign(new Error("This donation request has already been claimed"), { statusCode: 409 });
    }
    return updated;
};
const deleteDonationRequest = async (id, requesterEmail) => {
    const existing = await donationsCollection.findOne({
        _id: new ObjectId(id),
    });
    if (!existing) {
        throw Object.assign(new Error("Donation request not found"), {
            statusCode: 404,
        });
    }
    // requesterEmail carries the updater's email: the owner, or an admin deleting any request.
    const updater = await UserCollection.findOne({ email: requesterEmail });
    if (!updater) {
        throw Object.assign(new Error("User not found"), { statusCode: 404 });
    }
    if (updater.status === "blocked") {
        throw Object.assign(new Error("Blocked users cannot delete donation requests"), { statusCode: 403 });
    }
    const isAdmin = updater.role === "admin";
    if (!isAdmin) {
        if (existing.requesterEmail !== requesterEmail) {
            throw Object.assign(new Error("You can only delete your own donation requests"), { statusCode: 403 });
        }
        if (existing.status === "done" || existing.status === "canceled") {
            throw Object.assign(new Error("Completed or canceled requests cannot be deleted"), { statusCode: 409 });
        }
    }
    await donationsCollection.deleteOne({ _id: existing._id });
    return existing;
};
const updateDonationRequest = async (id, requesterEmail, payload) => {
    const existing = await donationsCollection.findOne({
        _id: new ObjectId(id),
    });
    if (!existing) {
        throw Object.assign(new Error("Donation request not found"), {
            statusCode: 404,
        });
    }
    // requesterEmail carries the updater's email: the owner, or an admin editing any request.
    const updater = await UserCollection.findOne({ email: requesterEmail });
    if (!updater) {
        throw Object.assign(new Error("User not found"), { statusCode: 404 });
    }
    if (updater.status === "blocked") {
        throw Object.assign(new Error("Blocked users cannot edit donation requests"), { statusCode: 403 });
    }
    const isAdmin = updater.role === "admin";
    if (!isAdmin) {
        if (existing.requesterEmail !== requesterEmail) {
            throw Object.assign(new Error("You can only edit your own donation requests"), { statusCode: 403 });
        }
        if (existing.status === "done" || existing.status === "canceled") {
            throw Object.assign(new Error("Completed or canceled requests cannot be edited"), { statusCode: 409 });
        }
    }
    const updated = await donationsCollection.findOneAndUpdate({ _id: existing._id }, { $set: { ...payload, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!updated) {
        throw Object.assign(new Error("Donation request not found"), {
            statusCode: 404,
        });
    }
    return updated;
};
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const getAllDonationRequests = async ({ status, search, page, limit, }) => {
    const filter = {};
    if (status !== "all") {
        filter.status = status;
    }
    const trimmedSearch = search.trim();
    if (trimmedSearch) {
        const pattern = new RegExp(escapeRegExp(trimmedSearch), "i");
        filter.$or = [
            { recipientName: pattern },
            { hospitalName: pattern },
            { recipientDistrict: pattern },
            { recipientUpazila: pattern },
            { bloodGroup: pattern },
        ];
    }
    const total = await donationsCollection.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const requests = await donationsCollection
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();
    return { requests, total, page, limit, totalPages };
};
const updateDonationStatus = async (id, updaterEmail, status) => {
    const updater = await UserCollection.findOne({ email: updaterEmail });
    if (!updater) {
        throw Object.assign(new Error("Updater not found"), { statusCode: 404 });
    }
    if (updater.status === "blocked") {
        throw Object.assign(new Error("Blocked users cannot update donation requests"), { statusCode: 403 });
    }
    if (updater.role !== "volunteer" && updater.role !== "admin") {
        throw Object.assign(new Error("Only volunteers and admins can update donation statuses"), { statusCode: 403 });
    }
    const updated = await donationsCollection.findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!updated) {
        throw Object.assign(new Error("Donation request not found"), {
            statusCode: 404,
        });
    }
    return updated;
};
const parseRequestDateTime = (request) => new Date(`${request.donationDate}T${request.donationTime}:00`);
const getPublicDonationRequests = async ({ search, bloodGroup, district, upazila, date, sort, page, limit, }) => {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayString = todayStart.toISOString().slice(0, 10);
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const filter = { status: "pending" };
    if (date) {
        filter.donationDate = date;
    }
    else {
        // Cheap pre-filter: donationDate is yyyy-mm-dd, so string >= today excludes most past rows.
        filter.donationDate = { $gte: todayString };
    }
    if (bloodGroup)
        filter.bloodGroup = bloodGroup;
    if (district)
        filter.recipientDistrict = district;
    if (upazila)
        filter.recipientUpazila = upazila;
    const trimmedSearch = search.trim();
    if (trimmedSearch) {
        const pattern = new RegExp(escapeRegExp(trimmedSearch), "i");
        filter.$or = [{ recipientName: pattern }, { hospitalName: pattern }];
    }
    const matched = await donationsCollection.find(filter).toArray();
    const upcoming = matched
        .map((request) => ({ request, at: parseRequestDateTime(request) }))
        .filter(({ at }) => !Number.isNaN(at.getTime()) && at >= now)
        .sort((a, b) => sort === "latest" ? b.at.getTime() - a.at.getTime() : a.at.getTime() - b.at.getTime());
    const total = upcoming.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const pageItems = upcoming.slice((page - 1) * limit, page * limit);
    const bloodGroupCounts = new Map();
    for (const { request } of upcoming) {
        bloodGroupCounts.set(request.bloodGroup, (bloodGroupCounts.get(request.bloodGroup) ?? 0) + 1);
    }
    const topBloodGroups = [...bloodGroupCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([group]) => group);
    return {
        requests: pageItems.map(({ request, at }) => ({
            ...request,
            isToday: at <= in24Hours,
        })),
        total,
        page,
        limit,
        totalPages,
        stats: {
            totalPending: total,
            totalToday: upcoming.filter(({ at }) => at <= in24Hours).length,
            topBloodGroups,
        },
    };
};
const getVolunteerOverview = async () => {
    const [totalDonors, totalRequests, fundingGroups] = await Promise.all([
        UserCollection.countDocuments({ role: "donor" }),
        donationsCollection.countDocuments({}),
        fundsCollection
            .aggregate([
            { $match: { status: "succeeded" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
            .toArray(),
    ]);
    return {
        totalDonors,
        totalRequests,
        totalFunding: fundingGroups[0]?.total ?? 0,
    };
};
const getNetworkImpactStats = async () => {
    const [totalDonors, successfulDonations, activeRequests, fundingGroups, districtGroups] = await Promise.all([
        UserCollection.countDocuments({ role: "donor" }),
        donationsCollection.countDocuments({ status: "done" }),
        donationsCollection.countDocuments({
            status: { $in: ["pending", "inprogress"] },
        }),
        fundsCollection
            .aggregate([
            { $match: { status: "succeeded" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
            .toArray(),
        donationsCollection
            .aggregate([
            { $match: { status: { $in: ["pending", "inprogress"] } } },
            { $group: { _id: "$recipientDistrict" } },
        ])
            .toArray(),
    ]);
    return {
        totalDonors,
        successfulDonations,
        activeRequests,
        activeDistricts: districtGroups.length,
        totalFundsRaised: fundingGroups[0]?.total ?? 0,
    };
};
export const DonationService = {
    getAllDonations,
    createDonationRequest,
    getMyDonationRequests,
    getDonationById,
    assignDonor,
    deleteDonationRequest,
    updateDonationRequest,
    getAllDonationRequests,
    updateDonationStatus,
    getVolunteerOverview,
    // Admin overview uses the same platform totals.
    getAdminOverview: getVolunteerOverview,
    getPublicDonationRequests,
    getNetworkImpactStats,
};
