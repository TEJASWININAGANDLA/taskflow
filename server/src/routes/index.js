import { Router } from 'express';
import {
  authenticate,
  loadProjectRole,
  requireProjectAdmin,
} from '../middleware/auth.js';
import * as auth from '../controllers/auth.controller.js';
import * as projects from '../controllers/project.controller.js';
import * as tasks from '../controllers/task.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';

const router = Router();

// ---- Auth ----
router.post('/auth/signup', auth.signup);
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.me);
router.get('/users', authenticate, auth.listUsers);

// ---- Dashboard ----
router.get('/dashboard', authenticate, dashboard.getDashboard);

// ---- Projects ----
router.get('/projects', authenticate, projects.listProjects);
router.post('/projects', authenticate, projects.createProject);
router.get('/projects/:id', authenticate, loadProjectRole, projects.getProject);
router.put('/projects/:id', authenticate, loadProjectRole, requireProjectAdmin, projects.updateProject);
router.delete('/projects/:id', authenticate, loadProjectRole, requireProjectAdmin, projects.deleteProject);

// ---- Project members (admin only for mutations) ----
router.post('/projects/:id/members', authenticate, loadProjectRole, requireProjectAdmin, projects.addMember);
router.put('/projects/:id/members/:userId', authenticate, loadProjectRole, requireProjectAdmin, projects.updateMemberRole);
router.delete('/projects/:id/members/:userId', authenticate, loadProjectRole, requireProjectAdmin, projects.removeMember);

// ---- Tasks (scoped to a project) ----
router.get('/projects/:id/tasks', authenticate, loadProjectRole, tasks.listTasks);
router.post('/projects/:id/tasks', authenticate, loadProjectRole, tasks.createTask);
router.put('/projects/:id/tasks/:taskId', authenticate, loadProjectRole, tasks.updateTask);
router.delete('/projects/:id/tasks/:taskId', authenticate, loadProjectRole, tasks.deleteTask);

export default router;
