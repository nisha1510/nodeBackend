import express from 'express';
import { refreshAccessToken } from '../controllers/userController.js';

import {
  createUser,
  loginUser,
  getAllUsers,
  getUserById,
  updateUser,
  updatePassword
} from '../controllers/userController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/signup', createUser);
router.post('/login', loginUser);

router.get('/', verifyToken, getAllUsers);
router.get('/:id', verifyToken, getUserById);
router.put('/:id', verifyToken, updateUser);
router.put('/:id/password', verifyToken, updatePassword);
router.post('/refresh', refreshAccessToken);

export default router;
