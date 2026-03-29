import express from 'express';
import {
  createTasksFromTemplate,
  createTemplate,
  deleteTemplate,
  getTemplates,
  updateTemplate,
} from '../controllers/templateController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.get('/', authenticate, getTemplates);
router.post('/', authenticate, createTemplate);
router.put('/:id', authenticate, updateTemplate);
router.delete('/:id', authenticate, deleteTemplate);
router.post('/:id/create-tasks', authenticate, createTasksFromTemplate);

export default router;
