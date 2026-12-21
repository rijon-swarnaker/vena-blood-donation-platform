import { FundsService } from "./fund.service.js";
const getAllFunds = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            message: "Funds retrieved successfully",
            data: await FundsService.getAllFunds()
        });
    }
    catch (error) {
        next(error);
    }
};
export const FundController = {
    getAllFunds,
};
