import { Contribution, fundsCollection } from "./fund.model.js"

const getAllFunds = async (): Promise<Contribution[]> => {
    const allFunds = await fundsCollection.find().toArray();
    return allFunds;

}

export const FundsService = {
    getAllFunds,
}