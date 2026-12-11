
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { BadRequestError, ConflictError } from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

export class UserService {

    // GET ALL USERS
    static async findAll(
        options: FindAllOptions
    ): Promise<[User[], number]> {

        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;

        return userRepository.findAndCount({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                isVerified: true,
                age: true,
                createdAt: true,
                updatedAt: true,
            },
            order: { [sort]: order },
            skip,
            take: limit,
        });
    }

    // GET USER BY ID
    static async findById(id: number): Promise<User> {

        const user = await userRepository.findOne({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isActive: true,
                isVerified: true,
                age: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!user) {
            throw new BadRequestError('User', id);
        }

        return user;
    }

    // CREATE USER BY ADMIN
    static async create(data: {
        name: string;
        email: string;
        password: string;
        age?: number;
        role?: 'admin' | 'user';
    }): Promise<User> {

        const email = data.email.trim().toLowerCase();

        const existing = await userRepository.findOne({
            where: { email }
        });

        if (existing) {
            throw new ConflictError(
                'A user with this email already exists'
            );
        }

        // Hash password before saving
        const hashedPassword = await bcrypt.hash(data.password, 10);

        // Admin-created accounts are automatically active and verified
        const user = userRepository.create({
            name: data.name.trim(),
            email,
            password: hashedPassword,
            age: data.age,
            role: data.role ?? 'user',
            isActive: true,
            isVerified: true,

            // No email verification token is needed
            verificationToken: null,
            verificationTokenExpiry: null,
        });

        const savedUser = await userRepository.save(user);

        logger.info('Admin-created account successfully', {
            userId: savedUser.id,
            email: savedUser.email,
            isVerified: savedUser.isVerified,
            isActive: savedUser.isActive,
        });

        // Never return the password
        delete (savedUser as any).password;

        return savedUser;
    }

    // UPDATE USER
    static async update(
        id: number,
        data: Partial<User>
    ): Promise<User> {

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new BadRequestError('User', id);
        }

        if (data.email && data.email !== user.email) {

            const email = data.email.trim().toLowerCase();

            const existing = await userRepository.findOne({
                where: { email }
            });

            if (existing) {
                throw new ConflictError(
                    'A user with this email already exists'
                );
            }

            user.email = email;
        }

        // Prevent accidental plaintext password updates
        const { email, ...updateData } = data;

        Object.assign(user, updateData);

        const savedUser = await userRepository.save(user);

        delete (savedUser as any).password;

        return savedUser;
    }

    // DELETE USER
    static async delete(id: number): Promise<void> {

        const user = await userRepository.findOne({
            where: { id }
        });

        if (!user) {
            throw new BadRequestError('User', id);
        }

        await userRepository.remove(user);

        logger.info('User deleted', { userId: id });
    }
}
