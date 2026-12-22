import { ObjectId } from "mongodb";
import { stripe } from "../../config/stripe.js";
import { Contribution, fundsCollection } from "./fund.model.js";
import { Stripe } from "stripe";
import env from "../../config/env.js";

const getAllFunds = async (): Promise<Contribution[]> => {
  const allFunds = await fundsCollection.find().toArray();
  return allFunds;
};

interface CreateDonationPayload {
  contributorId: string;
  contributorName: string;
  contributorEmail: string;
  amount: number;
}

export interface FundContributionsResult {
  contributions: Contribution[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalRaised: number;
}

const getFundContributions = async ({
  page,
  limit,
}: {
  page: number;
  limit: number;
}): Promise<FundContributionsResult> => {
  const [total, contributions, fundingGroups] = await Promise.all([
    fundsCollection.countDocuments({}),
    fundsCollection
      .find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    fundsCollection
      .aggregate<{
        total: number;
      }>([{ $match: { status: "succeeded" } }, { $group: { _id: null, total: { $sum: "$amount" } } }])
      .toArray(),
  ]);

  return {
    contributions,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    totalRaised: fundingGroups[0]?.total ?? 0,
  };
};

const createCheckoutSession = async (payload: CreateDonationPayload) => {
  const { contributorId, contributorName, contributorEmail, amount } = payload;

  // Validate donation amount
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error("Invalid donation amount");
  }

  const contributionId = new ObjectId();
  const now = new Date();

  // Create pending contribution
  await fundsCollection.insertOne({
    _id: contributionId,

    contributorId,
    contributorName,
    contributorEmail,

    amount,
    currency: "bdt",

    status: "pending",

    stripeCheckoutSessionId: null,
    stripePaymentIntentId: null,

    paidAt: null,

    createdAt: now,
    updatedAt: now,
  });

  const frontendUrl = (env.FRONTEND_URL ?? "").replace(/\/+$/, "");

  // Create Stripe Checkout Session
  const session = await stripe.checkout.sessions.create({
    mode: "payment",

    customer_email: contributorEmail,

    line_items: [
      {
        price_data: {
          currency: "bdt",

          product_data: {
            name: "Blood Donation Fund",
            description: "Donation for blood donation platform",
          },

          unit_amount: amount * 100,
        },

        quantity: 1,
      },
    ],

    metadata: {
      contributionId: contributionId.toString(),
      contributorId,
    },

    success_url:
      `${frontendUrl}/donation/success` +
      `?session_id={CHECKOUT_SESSION_ID}`,

    cancel_url: `${frontendUrl}/donation/cancel`,
  });

  // Save Checkout Session ID
  await fundsCollection.updateOne(
    {
      _id: contributionId,
    },
    {
      $set: {
        stripeCheckoutSessionId: session.id,
        updatedAt: new Date(),
      },
    },
  );

  return {
    checkoutUrl: session.url,
    sessionId: session.id,
  };
};

const handleStripeWebhook = async (session: Stripe.Checkout.Session) => {
  console.log("Handling Stripe webhook for session:", session.id);
  if (session.payment_status !== "paid") {
    return;
  }

  const contributionId = session.metadata?.contributionId;

  if (!contributionId) {
    throw new Error("Contribution ID missing");
  }

  if (!ObjectId.isValid(contributionId)) {
    throw new Error("Invalid contribution ID");
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  const result = await fundsCollection.updateOne(
    {
      _id: new ObjectId(contributionId),
      stripeCheckoutSessionId: session.id,
      status: "pending",
    },
    {
      $set: {
        status: "succeeded",
        stripePaymentIntentId: paymentIntentId,
        paidAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    // Already processed or record not found
    return;
  }
};

export const FundsService = {
  getAllFunds,
  getFundContributions,
  createCheckoutSession,
  handleStripeWebhook,
};
