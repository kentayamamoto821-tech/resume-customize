import { Router } from 'express';
import { jobDescriptionController } from '../controllers/job-description.controller.js';

export const jobDescriptionRouter = Router();

jobDescriptionRouter.get('/', jobDescriptionController.list);
jobDescriptionRouter.post('/', jobDescriptionController.create);
jobDescriptionRouter.get('/:id', jobDescriptionController.getById);
jobDescriptionRouter.put('/:id', jobDescriptionController.update);
jobDescriptionRouter.delete('/:id', jobDescriptionController.remove);
