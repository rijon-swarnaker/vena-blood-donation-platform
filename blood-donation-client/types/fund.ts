export const CONTRIBUTION_CURRENCY = ["bdt"] as const;
export const CONTRIBUTION_STATUS = ["pending", "succeeded"] as const;

export type ContributionCurrency = (typeof CONTRIBUTION_CURRENCY)[number];
export type ContributionStatus = (typeof CONTRIBUTION_STATUS)[number];

export interface Contribution {
  _id: string;
  contributorId: string;
  contributorName: string;
  amount: number;
  currency: ContributionCurrency;
  status: ContributionStatus;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}
