import express from 'express';
import { UserController } from './user.controller.js';
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";

const router = express.Router();

router.get('/all-users', requireAuth, requireRole("admin"), UserController.getAllUsersList);
router.get('/', requireAuth, requireRole("admin"), UserController.getAllUsers);
router.get('/:email', requireAuth, UserController.getUserByEmail);
router.patch('/:email', requireAuth, UserController.updateUser);

export const UserRoutes = router;
