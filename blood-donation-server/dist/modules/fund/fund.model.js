import { db } from "../../config/db.js";
export const CONTRIBUTION_CURRENCY = ["bdt"];
export const CONTRIBUTION_STATUS = [
    "pending",
    "succeeded",
];
export const fundsCollection = db.collection("fundings");
