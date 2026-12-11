
import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { createLogger } from '../utils/logger';

const logger = createLogger('DashboardController');

const userRepository = AppDataSource.getRepository(User);

export const dashboardController = {

    getStats: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {

        try {
            // Total registered users
            const totalUsers = await userRepository.count();

            // Total active users
            const activeUsers = await userRepository.count({
                where: { isActive: true }
            });

            // Total inactive users
            const inactiveUsers = await userRepository.count({
                where: { isActive: false }
            });

            // Total administrators
            const totalAdmins = await userRepository.count({
                where: { role: 'admin' }
            });

            // Total regular users
            const regularUsers = await userRepository.count({
                where: { role: 'user' }
            });

            // Verified accounts
            const verifiedUsers = await userRepository.count({
                where: { isVerified: true }
            });

            // Unverified accounts
            const unverifiedUsers = await userRepository.count({
                where: { isVerified: false }
            });

            logger.info('Dashboard statistics retrieved');

            res.status(200).json({
                success: true,
                message: 'Dashboard statistics retrieved successfully',
                data: {
                    users: {
                        total: totalUsers,
                        active: activeUsers,
                        inactive: inactiveUsers,
                        admins: totalAdmins,
                        regular: regularUsers,
                        verified: verifiedUsers,
                        unverified: unverifiedUsers
                    },
                    tasks: {
                        total: 0,
                        pending: 0,
                        inProgress: 0,
                        completed: 0
                    }
                }
            });

        } catch (error) {
            logger.error('Failed to retrieve dashboard statistics', {
                error
            });

            next(error);
        }
    }
};
