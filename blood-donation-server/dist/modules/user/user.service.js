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
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ACTIVE_FILTER = {
    $or: [{ status: "active" }, { status: { $exists: false } }],
};
const getAllUsersList = async ({ status, search, page, limit, }) => {
    const conditions = [];
    if (status === "active")
        conditions.push(ACTIVE_FILTER);
    if (status === "blocked")
        conditions.push({ status: "blocked" });
    const trimmedSearch = search.trim();
    if (trimmedSearch) {
        const pattern = new RegExp(escapeRegExp(trimmedSearch), "i");
        conditions.push({ $or: [{ name: pattern }, { email: pattern }] });
    }
    const filter = conditions.length > 0 ? { $and: conditions } : {};
    const [total, users, all, active, blocked, volunteers] = await Promise.all([
        UserCollection.countDocuments(filter),
        UserCollection.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        UserCollection.countDocuments({}),
        UserCollection.countDocuments(ACTIVE_FILTER),
        UserCollection.countDocuments({ status: "blocked" }),
        UserCollection.countDocuments({ role: "volunteer" }),
    ]);
    return {
        users,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        counts: { all, active, blocked, volunteers },
    };
};
export const UserService = {
    getAllUsers,
    getUserByEmail,
    updateUser,
    getAllUsersList
};
