import { fundsCollection } from "./fund.model.js";
const getAllFunds = async () => {
    const allFunds = await fundsCollection.find().toArray();
    return allFunds;
};
export const FundsService = {
    getAllFunds,
};
