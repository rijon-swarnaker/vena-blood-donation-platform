
import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const client = new MongoClient(process.env.MONGODB_URI as string);

const db = client.db("BloodBank_db");

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  emailAndPassword: {
    enabled: true,
  },

  user: {
    additionalFields: {
      bloodGroup: {
        type: "string",
        required: true,
        input: true,
      },

      district: {
        type: "string",
        required: true,
        input: true,
      },

      upazila: {
        type: "string",
        required: true,
        input: true,
      },

      termsAccepted: {
        type: "boolean",
        required: true,
        input: true,
      },
      status: {
        type: ["active", "blocked"],
        required: false,
        defaultValue: "active",
        input: false,
      },

      role: {
        type: ["donor" , 'volunteer' , 'admin'],
        required: false,
        defaultValue: "donor",
        input: false,
      },
    },
  },
});
