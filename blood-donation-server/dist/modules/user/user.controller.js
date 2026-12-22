import { UserService } from "./user.service.js";
const getAllUsers = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            data: await UserService.getAllUsers(),
        });
    }
    catch (error) {
        next(error);
    }
};
const getUserByEmail = async (req, res, next) => {
    try {
        const { email } = req.params;
        if (req.user?.role !== "admin" && req.user?.email !== email) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource",
            });
            return;
        }
        const user = await UserService.getUserByEmail(email);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            data: user,
        });
    }
    catch (error) {
        return next(error);
    }
};
const updateUser = async (req, res, next) => {
    try {
        const { email } = req.params;
        if (req.user?.role !== "admin" && req.user?.email !== email) {
            res.status(403).json({
                success: false,
                message: "You do not have permission to update this user",
            });
            return;
        }
        const { name, image, bloodGroup, district, upazila, role, status } = req.body;
        if (role !== undefined &&
            !["donor", "volunteer", "admin"].includes(role)) {
            res.status(400).json({
                success: false,
                message: "Invalid role",
            });
            return;
        }
        if (status !== undefined &&
            !["active", "blocked"].includes(status)) {
            res.status(400).json({
                success: false,
                message: "Invalid status",
            });
            return;
        }
        const payload = {};
        if (name !== undefined)
            payload.name = name;
        if (image !== undefined)
            payload.image = image;
        if (bloodGroup !== undefined)
            payload.bloodGroup = bloodGroup;
        if (district !== undefined)
            payload.district = district;
        if (upazila !== undefined)
            payload.upazila = upazila;
        if (role !== undefined)
            payload.role = role;
        if (status !== undefined)
            payload.status = status;
        if (Object.keys(payload).length === 0) {
            res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
            });
            return;
        }
        const updatedUser = await UserService.updateUser(email, payload);
        if (!updatedUser) {
            res.status(404).json({
                success: false,
                message: "User not found",
            });
            return;
        }
        res.status(200).json({
            success: true,
            message: "User information updated successfully",
            data: updatedUser,
        });
    }
    catch (error) {
        next(error);
    }
};
const getAllUsersList = async (req, res, next) => {
    try {
        const rawStatus = String(req.query.status ?? "all");
        const status = rawStatus === "active" || rawStatus === "blocked" ? rawStatus : "all";
        const search = String(req.query.search ?? "");
        const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "5"), 10) || 5));
        const data = await UserService.getAllUsersList({
            status,
            search,
            page,
            limit,
        });
        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
};
export const UserController = {
    getAllUsers,
    getUserByEmail,
    updateUser,
    getAllUsersList,
};
