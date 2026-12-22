
import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

const client = new MongoClient(process.env.MONGODB_URI as string);

const db = client.db("BloodBank_db");

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  emailAndPassword: {
    enabled: true,
  },

  // Issues short-lived JWTs (EdDSA keys stored in the `jwks` collection,
  // public keys served at /api/auth/jwks) so the Express API can verify
  // tokens independently via JWKS. Get one via GET /api/auth/token
  // (session cookie required) — see src/lib/api.ts on the client.
  plugins: [
    jwt({
      jwt: {
        issuer: "vena-donor-network",
        audience: "vena-api",
        expirationTime: "15m",
      },
    }),
  ],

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
