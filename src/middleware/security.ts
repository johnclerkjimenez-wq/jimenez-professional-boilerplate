
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

// HELMET SECURITY
export const helmetMiddleware = helmet({
    contentSecurityPolicy:
        process.env.NODE_ENV === 'production'
            ? undefined
            : false,

    crossOriginEmbedderPolicy: false,
});

// CORS CONFIGURATION
export const corsMiddleware = cors({

    // Allow Angular frontend
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',

    credentials: true,

    // Allowed HTTP methods
    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],

    // Allowed request headers
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Cache-Control',
        'Pragma'
    ],

    optionsSuccessStatus: 204
});

// API RATE LIMITER
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,

    max: 100,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
        },
    },
});
