import { UserCollection } from "./user.model.js";

const getAllUsers = async () =>{
    const users = await UserCollection.find().toArray();
    return users;
}

const getUserByEmail = async (email: string) => {
  const user = await UserCollection.findOne({ email });
  return user;
};

export const UserService = {
    getAllUsers,
    getUserByEmail
}