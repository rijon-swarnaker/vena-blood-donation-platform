import { MongoClient } from "mongodb";
import env from "./env.js";
const client = new MongoClient(env.DATABASE_URL);
export const connectToMongoDB = async () => {
    try {
        await client.connect();
        console.log('You successfully connected to the database');
        return client;
    }
    catch (err) {
        console.error("MongoDB connection failed:", err);
        throw err;
    }
};
export const db = client.db('BloodBank_db');
export async function disconnectFromMongoDB() {
    await client.close();
}
