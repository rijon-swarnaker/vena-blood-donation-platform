import { Contribution, fundsCollection } from "./fund.model.js"

const getAllFunds = async (): Promise<Contribution[]> => {
    const allFunds = await fundsCollection.find().toArray();
    return allFunds;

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
            .aggregate<{ total: number }>([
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
}