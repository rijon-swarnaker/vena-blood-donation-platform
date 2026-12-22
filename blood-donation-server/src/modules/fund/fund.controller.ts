import { NextFunction, Request, Response } from "express";
import { FundsService } from "./fund.service.js";
import { Stripe } from "stripe";
import { stripe } from "../../config/stripe.js";
import env from "../../config/env.js";

const getAllFunds = async (req: Request, res: Response, next: NextFunction) => {

    try{
        res.status(200).json({
            success: true,
            message: "Funds retrieved successfully",
            data: await FundsService.getAllFunds()
        });
    }
    catch(error){
        next(error);
    }
}

const createCheckoutSession = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { amount } = req.body;
    // Identity comes from the verified JWT (requireAuth), never from the body.
    const contributorId = req.user?.id ?? req.body.contributorId;
    const contributorName = req.user?.name ?? req.body.contributorName;
    const contributorEmail = req.user?.email ?? req.body.contributorEmail;

    const result =
      await FundsService.createCheckoutSession({
        contributorId,
        contributorName,
        contributorEmail,
        amount,
      });

    res.status(201).json({
      success: true,
      message: "Checkout session created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getFundContributions = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(
            50,
            Math.max(1, Number.parseInt(String(req.query.limit ?? "5"), 10) || 5),
        );

        const data = await FundsService.getFundContributions({ page, limit });

        res.status(200).json({
            success: true,
            message: "Fund contributions retrieved successfully",
            data,
        });
    } catch (error) {
        next(error);
    }
};

const handleStripeWebhook = async (
  req: Request,
  res: Response,
) => {
  const signature = req.headers["stripe-signature"];

  console.log("Stripe webhook received");

  if (!signature) {
    return res.status(400).send("Missing Stripe signature");
  }

  let event: Stripe.Event;


  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      env.STRIPE_WEBHOOK_SECRET as string
    );
    console.log("Stripe webhook event received:", event.type);
  } catch (error) {
    return res.status(400).send(
      `Webhook signature verification failed`
    );
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session =
        event.data.object as Stripe.Checkout.Session;

      await FundsService.handleStripeWebhook(session);
    }

    return res.status(200).json({
      received: true,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};


// const handleStripeWebhook = async (
//   req: Request,
//   res: Response
// ) => {
//   console.log("🔔 Stripe webhook received");

//   const signature = req.headers["stripe-signature"];

//   if (!signature) {
//     console.log("❌ Missing Stripe signature");
//     return res.status(400).send("Missing Stripe signature");
//   }

//   let event: Stripe.Event;

//   try {
//     event = stripe.webhooks.constructEvent(
//       req.body,
//       signature,
//       env.STRIPE_WEBHOOK_SECRET as string
//     );

//     console.log("✅ Signature verified");
//     console.log("📩 Event type:", event.type);
//     console.log("🆔 Event ID:", event.id);

//   } catch (error) {
//     console.error("❌ Signature verification failed:", error);

//     return res.status(400).send(
//       "Webhook signature verification failed"
//     );
//   }

//   try {
//     if (
//       event.type === "checkout.session.completed" ||
//       event.type === "checkout.session.async_payment_succeeded"
//     ) {
//       const session =
//         event.data.object as Stripe.Checkout.Session;

//       console.log("💳 Checkout Session ID:", session.id);
//       console.log("💰 Payment status:", session.payment_status);
//       console.log("📦 Metadata:", session.metadata);

//       await FundsService.handleStripeWebhook(session);

//       console.log("✅ FundsService.handleStripeWebhook completed");
//     } else {
//       console.log("ℹ️ Ignored event:", event.type);
//     }

//     return res.status(200).json({
//       received: true,
//     });

//   } catch (error) {
//     console.error("❌ Webhook processing failed:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Webhook processing failed",
//     });
//   }
// };

export const FundController = {
    getAllFunds,
    getFundContributions,
    createCheckoutSession,
    handleStripeWebhook,
}