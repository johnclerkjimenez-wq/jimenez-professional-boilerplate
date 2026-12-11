
import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/data-source';
import { Task, TaskStatus } from '../entities/Task';
import { User } from '../entities/User';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskController');

const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

const validStatuses: TaskStatus[] = [
    'pending',
    'in_progress',
    'completed'
];

export const taskController = {

    // CREATE TASK
    createTask: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { title, description, assignedToId, dueDate } = req.body;

            if (!title || typeof title !== 'string' || !title.trim()) {
                res.status(400).json({
                    success: false,
                    message: 'Task title is required.'
                });
                return;
            }

            const creator = await userRepository.findOneBy({
                id: req.user!.userId
            });

            if (!creator) {
                res.status(404).json({
                    success: false,
                    message: 'Admin user not found.'
                });
                return;
            }

            let assignedUser: User | null = null;

            if (assignedToId !== undefined && assignedToId !== null) {
                assignedUser = await userRepository.findOneBy({
                    id: Number(assignedToId)
                });

                if (!assignedUser) {
                    res.status(404).json({
                        success: false,
                        message: 'Assigned user not found.'
                    });
                    return;
                }
            }

            const parsedDueDate = dueDate ? new Date(dueDate) : null;

            if (dueDate && isNaN(parsedDueDate!.getTime())) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid due date.'
                });
                return;
            }

            const task = taskRepository.create({
                title: title.trim(),
                description: description || null,
                status: 'pending',
                assignedTo: assignedUser,
                createdBy: creator,
                dueDate: parsedDueDate
            });

            const savedTask = await taskRepository.save(task);

            logger.info('Task created successfully', {
                taskId: savedTask.id
            });

            res.status(201).json({
                success: true,
                message: 'Task created successfully.',
                data: savedTask
            });

        } catch (error) {
            next(error);
        }
    },

    // GET ALL TASKS + SEARCH + FILTER
    getAllTasks: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const { search, status } = req.query;

            const query = taskRepository
                .createQueryBuilder('task')
                .leftJoinAndSelect('task.assignedTo', 'assignedTo')
                .leftJoinAndSelect('task.createdBy', 'createdBy')
                .orderBy('task.createdAt', 'DESC');

            if (search && typeof search === 'string') {
                query.andWhere(
                    '(task.title LIKE :search OR task.description LIKE :search)',
                    { search: `%${search}%` }
                );
            }

            if (status && typeof status === 'string') {
                if (!validStatuses.includes(status as TaskStatus)) {
                    res.status(400).json({
                        success: false,
                        message: 'Invalid task status.'
                    });
                    return;
                }

                query.andWhere('task.status = :status', { status });
            }

            const tasks = await query.getMany();

            res.status(200).json({
                success: true,
                message: 'Tasks retrieved successfully.',
                data: tasks
            });

        } catch (error) {
            next(error);
        }
    },

    // GET SINGLE TASK
    getTaskById: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.'
                });
                return;
            }

           const task = await taskRepository.findOne({
            where: { id: taskId },
            relations: {
            assignedTo: true,
            createdBy: true
            }
            });

            if (!task) {
                res.status(404).json({
                    success: false,
                    message: 'Task not found.'
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: task
            });

        } catch (error) {
            next(error);
        }
    },

    // UPDATE TASK
    updateTask: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.'
                });
                return;
            }

            const task = await taskRepository.findOne({
            where: { id: taskId },
            relations: {
            assignedTo: true,
            createdBy: true
            }
            });

            if (!task) {
                res.status(404).json({
                    success: false,
                    message: 'Task not found.'
                });
                return;
            }

            const { title, description, status, assignedToId, dueDate } = req.body;

            if (title !== undefined) {
                if (typeof title !== 'string' || !title.trim()) {
                    res.status(400).json({
                        success: false,
                        message: 'Task title cannot be empty.'
                    });
                    return;
                }

                task.title = title.trim();
            }

            if (description !== undefined) {
                task.description = description || null;
            }

            if (status !== undefined) {
                if (!validStatuses.includes(status)) {
                    res.status(400).json({
                        success: false,
                        message: 'Invalid task status.'
                    });
                    return;
                }

                task.status = status;
            }

            if (assignedToId !== undefined) {
                if (assignedToId === null) {
                    task.assignedTo = null;
                } else {
                    const assignedUser = await userRepository.findOneBy({
                        id: Number(assignedToId)
                    });

                    if (!assignedUser) {
                        res.status(404).json({
                            success: false,
                            message: 'Assigned user not found.'
                        });
                        return;
                    }

                    task.assignedTo = assignedUser;
                }
            }

            if (dueDate !== undefined) {
                if (dueDate === null || dueDate === '') {
                    task.dueDate = null;
                } else {
                    const parsedDate = new Date(dueDate);

                    if (isNaN(parsedDate.getTime())) {
                        res.status(400).json({
                            success: false,
                            message: 'Invalid due date.'
                        });
                        return;
                    }

                    task.dueDate = parsedDate;
                }
            }

            const updatedTask = await taskRepository.save(task);

            logger.info('Task updated successfully', {
                taskId: updatedTask.id
            });

            res.status(200).json({
                success: true,
                message: 'Task updated successfully.',
                data: updatedTask
            });

        } catch (error) {
            next(error);
        }
    },

    // DELETE TASK
    deleteTask: async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const taskId = Number(req.params.id);

            if (!Number.isInteger(taskId) || taskId <= 0) {
                res.status(400).json({
                    success: false,
                    message: 'Invalid task ID.'
                });
                return;
            }

            const task = await taskRepository.findOneBy({
                id: taskId
            });

            if (!task) {
                res.status(404).json({
                    success: false,
                    message: 'Task not found.'
                });
                return;
            }

            await taskRepository.remove(task);

            logger.info('Task deleted successfully', {
                taskId
            });

            res.status(200).json({
                success: true,
                message: 'Task deleted successfully.'
            });

        } catch (error) {
            next(error);
        }
    }
};
