import { NextFunction, Request, Response } from "express";
import { DonationService } from "./donation.service.js";


const getAllDonations = async (req: Request, res: Response , next: NextFunction) => {
   try{
     res.status(200).json({
        success: true,
        message: "Donations retrieved successfully",
        data: await DonationService.getAllDonations()
    });
   }catch(error){
    next(error)
   }

   
}



export const DonationController = {
    getAllDonations,
}