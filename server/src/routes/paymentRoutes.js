import express from 'express';
import {
    initiatePayment,
    completePayment,
    getClubPaymentHistory,
    checkSubscriptionStatus
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All payment routes require authentication
router.post('/payments/initiate', authenticate, initiatePayment);
router.post('/payments/:paymentId/complete', authenticate, completePayment);
router.get('/clubs/:clubId/payments', authenticate, getClubPaymentHistory);
router.get('/clubs/:clubId/subscription-status', authenticate, checkSubscriptionStatus);

export default router;
