
import { donationsCollection, type BloodRequest } from "./donation.model.js";


const getAllDonations = async (): Promise<BloodRequest[]> => {
    const donations = donationsCollection.find().toArray();
  return donations;
};

export const DonationService = {
  getAllDonations,
};