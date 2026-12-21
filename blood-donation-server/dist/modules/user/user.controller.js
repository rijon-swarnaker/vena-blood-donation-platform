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
        const { name, image, bloodGroup, district, upazila } = req.body;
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
export const UserController = {
    getAllUsers,
    getUserByEmail,
    updateUser,
};
