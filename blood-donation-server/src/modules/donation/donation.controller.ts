import { NextFunction, Request, Response } from "express";
import { DonationService } from "./donation.service.js";
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type CreateBloodRequestPayload,
} from "./donation.model.js";

const getAllDonations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.status(200).json({
      success: true,
      message: "Donations retrieved successfully",
      data: await DonationService.getAllDonations(),
    });
  } catch (error) {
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
] as const;

const createDonationRequest = async (
  req: Request<{}, {}, Partial<CreateBloodRequestPayload>>,
  res: Response,
  next: NextFunction,
): Promise<void> => {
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

    if (
      !(BLOOD_GROUPS as readonly string[]).includes(body.bloodGroup as string)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
      return;
    }

    const payload: CreateBloodRequestPayload = {
      requesterId: (body.requesterId as string).trim(),
      requesterName: (body.requesterName as string).trim(),
      requesterEmail: (body.requesterEmail as string).trim(),
      recipientName: (body.recipientName as string).trim(),
      recipientDistrict: (body.recipientDistrict as string).trim(),
      recipientUpazila: (body.recipientUpazila as string).trim(),
      hospitalName: (body.hospitalName as string).trim(),
      fullAddress: (body.fullAddress as string).trim(),
      bloodGroup: body.bloodGroup as BloodGroup,
      donationDate: (body.donationDate as string).trim(),
      donationTime: (body.donationTime as string).trim(),
      requestMessage: (body.requestMessage as string).trim(),
    };

    const created = await DonationService.createDonationRequest(payload);

    res.status(201).json({
      success: true,
      message: "Donation request created successfully",
      data: created,
    });
  } catch (error) {
    next(error);
  }
};

export const DonationController = {
  getAllDonations,
  createDonationRequest,
};
