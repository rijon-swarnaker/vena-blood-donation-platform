import express from 'express';
import { UserController } from './user.controller.js';

const router = express.Router();


router.get('/', UserController.getAllUsers);
router.get('/all-users', UserController.getAllUsersList);
router.get('/:email', UserController.getUserByEmail);
router.patch('/:email', UserController.updateUser);

export const UserRoutes = router;