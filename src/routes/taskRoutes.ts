
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/adminMiddleware';
import { taskController } from '../controllers/taskController';

const router = Router();

// Protect all task routes: logged-in admin only
router.use(authMiddleware);
router.use(adminMiddleware);

// CREATE TASK
router.post('/', taskController.createTask);

// GET ALL TASKS (with search and status filter)
router.get('/', taskController.getAllTasks);

// GET SINGLE TASK
router.get('/:id', taskController.getTaskById);

// UPDATE TASK
router.put('/:id', taskController.updateTask);

// DELETE TASK
router.delete('/:id', taskController.deleteTask);

export default router;
