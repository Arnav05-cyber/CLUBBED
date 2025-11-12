import express from 'express';
import {
    signup,
    signin,
    updateProfile,
    changePassword,
    deleteAccount,
    adminUpdateUser,
    getAllUsers,
    getUserProfile
} from '../controllers/userController.js';
import { authenticate, isAdmin } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';

const router = express.Router();

// Public routes
router.post('/users/signup', signup);
router.post('/users/signin', signin);

// Profile viewing (public but shows more info if viewing own profile)
router.get('/users/:userId/profile', optionalAuth, getUserProfile);

// Protected user routes (user can manage their own account)
router.patch('/users/:userId/update', authenticate, updateProfile);
router.patch('/users/:userId/change-password', authenticate, changePassword);
router.delete('/users/:userId', authenticate, deleteAccount);

// Admin only routes
router.get('/admin/users', authenticate, isAdmin, getAllUsers);
router.patch('/admin/users/:userId', authenticate, isAdmin, adminUpdateUser);

export default router;
