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
  _id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string;
  createdAt: string;
  updatedAt: string;
  bloodGroup: TBloodGroup;
  district: string;
  upazila: string;
  termsAccepted: boolean;
  role: "donor" | "admin" | "volunteer";
};

// User update type
export type TUserUpdate = Partial<
  Pick<
    TUser,
    "name" | "image" | "bloodGroup" | "district" | "upazila"
  >
>;