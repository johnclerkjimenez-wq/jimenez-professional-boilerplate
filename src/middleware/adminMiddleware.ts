
import { Request, Response, NextFunction } from 'express';

interface AuthenticatedRequest extends Request {
    user?: {
        userId: number;
        email: string;
        role: 'admin' | 'user';
    };
}

export const adminMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {

    const authenticatedReq = req as AuthenticatedRequest;
    const user = authenticatedReq.user;

    // Check if user is authenticated
    if (!user) {
        res.status(401).json({
            success: false,
            message: 'Unauthorized. Please login first.'
        });
        return;
    }

    // Check if user has admin privileges
    if (user.role !== 'admin') {
        res.status(403).json({
            success: false,
            message: 'Forbidden. Admin access required.'
        });
        return;
    }

    next();
};
