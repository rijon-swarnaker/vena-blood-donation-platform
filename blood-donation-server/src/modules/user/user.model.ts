import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";

export type TBloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type TUser = {
  _id: ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string;
  createdAt: Date;
  updatedAt: Date;
  bloodGroup: TBloodGroup;
  district: string;
  upazila: string;
  termsAccepted: boolean;
  role: "donor" | "admin" | "volunteer";
  status: "active" | "blocked";
};
export type TUserUpdate = Partial<
  Pick<
    TUser,
    | "name"
    | "image"
    | "bloodGroup"
    | "district"
    | "upazila"
    | "role"
    | "status"
  >
>;

export const UserCollection = db.collection<TUser>("user");