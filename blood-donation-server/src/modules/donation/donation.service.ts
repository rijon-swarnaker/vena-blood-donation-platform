
import {
  donationsCollection,
  type BloodRequest,
  type CreateBloodRequestPayload,
} from "./donation.model.js";
import { UserCollection } from "../user/user.model.js";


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

export const DonationService = {
  getAllDonations,
  createDonationRequest,
};
