
import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

export const CONTRIBUTION_CURRENCY = ["bdt"] as const;

export const CONTRIBUTION_STATUS = [
  "pending",
  "succeeded",
] as const;

export type ContributionCurrency =
  (typeof CONTRIBUTION_CURRENCY)[number];

export type ContributionStatus =
  (typeof CONTRIBUTION_STATUS)[number];

export interface Contribution {
  _id: ObjectId;

  contributorId: string;
  contributorName: string;
  contributorEmail: string; // Added

  amount: number;
  currency: ContributionCurrency;

  status: ContributionStatus;

  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;

  paidAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export const fundsCollection =
  db.collection<Contribution>("fundings");
