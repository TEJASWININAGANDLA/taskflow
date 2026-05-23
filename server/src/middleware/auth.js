import { verifyToken } from '../utils/jwt.js';
import { query } from '../config/db.js';
import { ApiError } from '../utils/validate.js';

/**
 * Requires a valid Bearer token. Attaches req.user = { id, name, email, role }.
 */
export const authenticate = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new ApiError(401, 'Authentication required.');

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      throw new ApiError(401, 'Invalid or expired session. Please log in again.');
    }

    const { rows } = await query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [decoded.id]
    );
    if (!rows[0]) throw new ApiError(401, 'Account no longer exists.');

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Requires the global role to be admin (e.g. platform-wide actions).
 */
export const requireGlobalAdmin = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'Admin privileges required.'));
  }
  next();
};

/**
 * Loads the caller's membership/role for :projectId and attaches
 * req.membership = { role } plus req.isProjectAdmin.
 * Global admins are treated as project admins everywhere.
 */
export const loadProjectRole = async (req, _res, next) => {
  try {
    const projectId = Number(req.params.projectId || req.params.id);
    if (!Number.isInteger(projectId)) throw new ApiError(400, 'Invalid project id.');

    const { rows } = await query(
      'SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2',
      [projectId, req.user.id]
    );

    const isGlobalAdmin = req.user.role === 'admin';
    if (!rows[0] && !isGlobalAdmin) {
      throw new ApiError(403, 'You are not a member of this project.');
    }

    req.projectId = projectId;
    req.membership = rows[0] || { role: 'admin' };
    req.isProjectAdmin = isGlobalAdmin || req.membership.role === 'admin';
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Gate that requires project-admin (or global admin) for the route.
 * Must run after loadProjectRole.
 */
export const requireProjectAdmin = (req, _res, next) => {
  if (!req.isProjectAdmin) {
    return next(new ApiError(403, 'Only project admins can perform this action.'));
  }
  next();
};
