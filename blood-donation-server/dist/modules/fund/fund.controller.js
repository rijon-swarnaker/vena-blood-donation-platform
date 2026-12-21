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
const getFundContributions = async (req, res, next) => {
    try {
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "5"), 10) || 5));
        const data = await FundsService.getFundContributions({ page, limit });
        res.status(200).json({
            success: true,
            message: "Fund contributions retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
export const FundController = {
    getAllFunds,
    getFundContributions,
};
