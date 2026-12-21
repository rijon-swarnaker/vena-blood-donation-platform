import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const BLOOD_REQUEST_STATUS = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type BloodRequestStatus = (typeof BLOOD_REQUEST_STATUS)[number];

export interface BloodRequest {
  _id: ObjectId;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;

  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;

  hospitalName: string;
  fullAddress: string;

  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;

  requestMessage: string;

  status: BloodRequestStatus;

  assignedDonorId: string | null;
  assignedDonorName: string | null;
  assignedDonorEmail: string | null;
  assignedDonorImage: string | null;

  createdAt: Date;
  updatedAt: Date;
}


/** Client-supplied fields when creating a request; server fills status/assignee/timestamps. */
export type CreateBloodRequestPayload = Omit<
  BloodRequest,
  | "_id"
  | "status"
  | "assignedDonorId"
  | "assignedDonorName"
  | "assignedDonorEmail"
  | "assignedDonorImage"
  | "createdAt"
  | "updatedAt"
>;

export const donationsCollection = db.collection<BloodRequest>("donations");