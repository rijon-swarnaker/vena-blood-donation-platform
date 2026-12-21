import { UserCollection } from "./user.model.js";
const getAllUsers = async () => {
    const users = await UserCollection.find().toArray();
    return users;
};
const getUserByEmail = async (email) => {
    const user = await UserCollection.findOne({ email });
    return user;
};
const updateUser = async (email, payload) => {
    const result = await UserCollection.updateOne({ email }, {
        $set: {
            ...payload,
            updatedAt: new Date()
        }
    });
    if (result.matchedCount === 0) {
        return null;
    }
    return await UserCollection.findOne({ email });
};
export const UserService = {
    getAllUsers,
    getUserByEmail,
    updateUser
};
