
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import {
    ConflictError,
    UnauthorizedError
} from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

const jwtSecret =
    process.env.JWT_SECRET || 'change-this-secret-in-production';

const jwtExpiresIn =
    (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'];

interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

interface RegisterResponse {
    user: {
        id: number;
        email: string;
        name: string;
        isVerified: boolean;
    };
}

interface LoginInput {
    email: string;
    password: string;
}

interface TokenPayload {
    userId: number;
    email: string;
    role: 'admin' | 'user';
}

interface AuthResponse {
    token: string;
    user: {
        id: number;
        email: string;
        name: string;
        role: 'admin' | 'user';
    };
}

export class AuthService {

    // REGISTER USER
    static async register(
        input: RegisterInput
    ): Promise<RegisterResponse> {

        const name = input.name.trim();
        const email = input.email.trim().toLowerCase();

        const existingUser = await userRepository.findOne({
            where: { email },
            select: { id: true }
        });

        if (existingUser) {
            throw new ConflictError('Email is already registered');
        }

        const saltRounds =
            Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

        const hashedPassword = await bcrypt.hash(
            input.password,
            saltRounds
        );

        // Public registration remains unverified
        const newUser = userRepository.create({
            name,
            email,
            password: hashedPassword,
            isActive: true,
            isVerified: false,
            role: 'user'
        });

        const savedUser = await userRepository.save(newUser);

        logger.info('User registered successfully', {
            userId: savedUser.id,
            email: savedUser.email
        });

        return {
            user: {
                id: savedUser.id,
                email: savedUser.email,
                name: savedUser.name,
                isVerified: savedUser.isVerified
            }
        };
    }

    // LOGIN USER
    static async login(
        input: LoginInput
    ): Promise<AuthResponse> {

        const email = input.email.trim().toLowerCase();
        const { password } = input;

        const user = await userRepository.findOne({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                password: true,
                isActive: true,
                isVerified: true,
                role: true
            }
        });

        if (!user) {
            logger.warn('Login attempt with non-existent email', {
                email
            });

            throw new UnauthorizedError(
                'Invalid email or password'
            );
        }

        // Check verification
        if (!user.isVerified) {
            throw new UnauthorizedError(
                'Please verify your email address before logging in.'
            );
        }

        // Check active status
        if (!user.isActive) {
            throw new UnauthorizedError(
                'Account is deactivated'
            );
        }

        // Compare hashed password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            logger.warn('Login attempt with wrong password', {
                email
            });

            throw new UnauthorizedError(
                'Invalid email or password'
            );
        }

        // Generate JWT
        const tokenPayload: TokenPayload = {
            userId: user.id,
            email: user.email,
            role: user.role
        };

        const token = jwt.sign(
            tokenPayload,
            jwtSecret,
            { expiresIn: jwtExpiresIn }
        );

        logger.info('User logged in successfully', {
            userId: user.id,
            email
        });

        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
            }
        };
    }

    // VERIFY JWT TOKEN
    static async verifyToken(
        token: string
    ): Promise<TokenPayload> {

        try {
            const decoded = jwt.verify(
                token,
                jwtSecret
            ) as TokenPayload;

            return decoded;

        } catch (error) {

            if (error instanceof jwt.TokenExpiredError) {
                throw new UnauthorizedError(
                    'Token has expired'
                );
            }

            if (error instanceof jwt.JsonWebTokenError) {
                throw new UnauthorizedError(
                    'Invalid token'
                );
            }

            throw new UnauthorizedError(
                'Authentication failed'
            );
        }
    }

    // GET USER FROM TOKEN
    static async getUserFromToken(
        token: string
    ): Promise<User> {

        const decoded = await this.verifyToken(token);

        const user = await userRepository.findOne({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                isVerified: true,
                createdAt: true
            }
        });

        if (!user) {
            throw new UnauthorizedError(
                'User not found'
            );
        }

        if (!user.isActive) {
            throw new UnauthorizedError(
                'Account is deactivated'
            );
        }

        return user;
    }
}
