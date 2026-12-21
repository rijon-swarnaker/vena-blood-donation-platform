import { NextFunction, Request, Response } from "express";
import { UserService } from "./user.service.js";

const getAllUsers = async (req: Request, res: Response , next: NextFunction) => {
    try{
        res.status(200).json({
            success: true,
            message: "Users retrieved successfully",
            data: await UserService.getAllUsers()
        });
    }catch(error){
        next(error)
    }
}
const getUserByEmail = async (
  req: Request<{ email: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email } = req.params;

    const user = await UserService.getUserByEmail(email);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: user
    });

  } catch (error) {
    return next(error);
  }
};


export const UserController = {
    getAllUsers,
    getUserByEmail
}