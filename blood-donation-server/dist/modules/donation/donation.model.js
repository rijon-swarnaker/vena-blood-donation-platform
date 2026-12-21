import { db } from "../../config/db.js";
export const BLOOD_GROUPS = [
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-",
];
export const BLOOD_REQUEST_STATUS = [
    "pending",
    "inprogress",
    "done",
    "canceled",
];
export const donationsCollection = db.collection("donations");
