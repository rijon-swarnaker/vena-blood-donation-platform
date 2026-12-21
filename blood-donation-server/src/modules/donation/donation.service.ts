
import { ObjectId } from "mongodb";
import {
  donationsCollection,
  type BloodRequest,
  type BloodRequestStatus,
  type CreateBloodRequestPayload,
} from "./donation.model.js";
import { UserCollection } from "../user/user.model.js";
import { fundsCollection } from "../fund/fund.model.js";


const getAllDonations = async (): Promise<BloodRequest[]> => {
    const donations = donationsCollection.find().toArray();
  return donations;
};

const createDonationRequest = async (
  payload: CreateBloodRequestPayload,
): Promise<BloodRequest> => {
  const requester = await UserCollection.findOne({
    email: payload.requesterEmail,
  });

  if (!requester) {
    throw Object.assign(new Error("Requester not found"), { statusCode: 404 });
  }

  // Legacy users without a status field are treated as active.
  if (requester.status === "blocked") {
    throw Object.assign(
      new Error("Blocked users cannot create donation requests"),
      { statusCode: 403 },
    );
  }

  const now = new Date();
  const newRequest: Omit<BloodRequest, "_id"> = {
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

  const result = await donationsCollection.insertOne(
    newRequest as BloodRequest,
  );

  const created = await donationsCollection.findOne({ _id: result.insertedId });
  if (!created) {
    throw Object.assign(new Error("Failed to create donation request"), {
      statusCode: 500,
    });
  }
  return created;
};

export interface MyDonationRequestsResult {
  requests: BloodRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: Record<BloodRequestStatus, number> & { all: number };
}

const getMyDonationRequests = async (
  requesterEmail: string,
  status: BloodRequestStatus | "all",
  page: number,
  limit: number,
): Promise<MyDonationRequestsResult> => {
  const filter =
    status === "all"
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
    .aggregate<{ _id: BloodRequestStatus; count: number }>([
      { $match: { requesterEmail } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
    .toArray();

  const counts: MyDonationRequestsResult["counts"] = {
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

const getDonationById = async (id: string): Promise<BloodRequest | null> => {
  return donationsCollection.findOne({ _id: new ObjectId(id) });
};

const assignDonor = async (
  id: string,
  donorEmail: string,
): Promise<BloodRequest> => {
  const donor = await UserCollection.findOne({ email: donorEmail });

  if (!donor) {
    throw Object.assign(new Error("Donor not found"), { statusCode: 404 });
  }
  if (donor.status === "blocked") {
    throw Object.assign(
      new Error("Blocked users cannot confirm donation requests"),
      { statusCode: 403 },
    );
  }
  // Any signed-in role (donor, volunteer, admin) may confirm; blocked users may not.

  // Atomic single-claim: only one concurrent update can win the pending -> inprogress transition.
  const updated = await donationsCollection.findOneAndUpdate(
    { _id: new ObjectId(id), status: "pending" },
    {
      $set: {
        assignedDonorId: donor._id.toString(),
        assignedDonorName: donor.name,
        assignedDonorEmail: donor.email,
        assignedDonorImage: donor.image ?? null,
        status: "inprogress",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    const existing = await donationsCollection.findOne({
      _id: new ObjectId(id),
    });
    if (!existing) {
      throw Object.assign(new Error("Donation request not found"), {
        statusCode: 404,
      });
    }
    throw Object.assign(
      new Error("This donation request has already been claimed"),
      { statusCode: 409 },
    );
  }

  return updated;
};

const deleteDonationRequest = async (
  id: string,
  requesterEmail: string,
): Promise<BloodRequest> => {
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
    throw Object.assign(
      new Error("Blocked users cannot delete donation requests"),
      { statusCode: 403 },
    );
  }

  const isAdmin = updater.role === "admin";
  if (!isAdmin) {
    if (existing.requesterEmail !== requesterEmail) {
      throw Object.assign(
        new Error("You can only delete your own donation requests"),
        { statusCode: 403 },
      );
    }

    if (existing.status === "done" || existing.status === "canceled") {
      throw Object.assign(
        new Error("Completed or canceled requests cannot be deleted"),
        { statusCode: 409 },
      );
    }
  }

  await donationsCollection.deleteOne({ _id: existing._id });
  return existing;
};

export type UpdateDonationRequestPayload = Partial<
  Pick<
    CreateBloodRequestPayload,
    | "recipientName"
    | "recipientDistrict"
    | "recipientUpazila"
    | "hospitalName"
    | "fullAddress"
    | "bloodGroup"
    | "donationDate"
    | "donationTime"
    | "requestMessage"
  >
>;

const updateDonationRequest = async (
  id: string,
  requesterEmail: string,
  payload: UpdateDonationRequestPayload,
): Promise<BloodRequest> => {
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
    throw Object.assign(
      new Error("Blocked users cannot edit donation requests"),
      { statusCode: 403 },
    );
  }

  const isAdmin = updater.role === "admin";
  if (!isAdmin) {
    if (existing.requesterEmail !== requesterEmail) {
      throw Object.assign(
        new Error("You can only edit your own donation requests"),
        { statusCode: 403 },
      );
    }

    if (existing.status === "done" || existing.status === "canceled") {
      throw Object.assign(
        new Error("Completed or canceled requests cannot be edited"),
        { statusCode: 409 },
      );
    }
  }

  const updated = await donationsCollection.findOneAndUpdate(
    { _id: existing._id },
    { $set: { ...payload, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw Object.assign(new Error("Donation request not found"), {
      statusCode: 404,
    });
  }
  return updated;
};

export interface AllDonationRequestsResult {
  requests: BloodRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAllDonationRequests = async ({
  status,
  search,
  page,
  limit,
}: {
  status: BloodRequestStatus | "all";
  search: string;
  page: number;
  limit: number;
}): Promise<AllDonationRequestsResult> => {
  const filter: Record<string, unknown> = {};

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

const updateDonationStatus = async (
  id: string,
  updaterEmail: string,
  status: BloodRequestStatus,
): Promise<BloodRequest> => {
  const updater = await UserCollection.findOne({ email: updaterEmail });

  if (!updater) {
    throw Object.assign(new Error("Updater not found"), { statusCode: 404 });
  }
  if (updater.status === "blocked") {
    throw Object.assign(
      new Error("Blocked users cannot update donation requests"),
      { statusCode: 403 },
    );
  }
  if (updater.role !== "volunteer" && updater.role !== "admin") {
    throw Object.assign(
      new Error("Only volunteers and admins can update donation statuses"),
      { statusCode: 403 },
    );
  }

  const updated = await donationsCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw Object.assign(new Error("Donation request not found"), {
      statusCode: 404,
    });
  }
  return updated;
};

export interface VolunteerOverviewStats {
  totalDonors: number;
  totalRequests: number;
  totalFunding: number;
}

const getVolunteerOverview = async (): Promise<VolunteerOverviewStats> => {
  const [totalDonors, totalRequests, fundingGroups] = await Promise.all([
    UserCollection.countDocuments({ role: "donor" }),
    donationsCollection.countDocuments({}),
    fundsCollection
      .aggregate<{ total: number }>([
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
};
