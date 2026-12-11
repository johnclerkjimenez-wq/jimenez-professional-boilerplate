import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/adminMiddleware';
import { dashboardController } from '../controllers/dashboardController';

const router = Router();

router.get(
    '/dashboard',
    authMiddleware,
    adminMiddleware,
    dashboardController.getStats
);
    
export default router;