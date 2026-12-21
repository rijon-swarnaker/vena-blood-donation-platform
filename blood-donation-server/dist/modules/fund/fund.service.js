import { fundsCollection } from "./fund.model.js";
const getAllFunds = async () => {
    const allFunds = await fundsCollection.find().toArray();
    return allFunds;
};
const getFundContributions = async ({ page, limit, }) => {
    const [total, contributions, fundingGroups] = await Promise.all([
        fundsCollection.countDocuments({}),
        fundsCollection
            .find()
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        fundsCollection
            .aggregate([
            { $match: { status: "succeeded" } },
            { $group: { _id: null, total: { $sum: "$amount" } } },
        ])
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
export const FundsService = {
    getAllFunds,
    getFundContributions,
};
