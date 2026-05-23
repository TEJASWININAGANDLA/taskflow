import { query, withTransaction } from '../config/db.js';
import { validate, ApiError } from '../utils/validate.js';

/**
 * List projects the caller can see.
 * Global admins see all; members see only projects they belong to.
 */
export const listProjects = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const sql = isAdmin
      ? `SELECT p.*, u.name AS owner_name,
                (SELECT COUNT(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
                (SELECT COUNT(*)::int FROM project_members m WHERE m.project_id = p.id) AS member_count
         FROM projects p
         JOIN users u ON u.id = p.owner_id
         ORDER BY p.created_at DESC`
      : `SELECT p.*, u.name AS owner_name,
                (SELECT COUNT(*)::int FROM tasks t WHERE t.project_id = p.id) AS task_count,
                (SELECT COUNT(*)::int FROM project_members m WHERE m.project_id = p.id) AS member_count
         FROM projects p
         JOIN users u ON u.id = p.owner_id
         JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
         ORDER BY p.created_at DESC`;
    const params = isAdmin ? [] : [req.user.id];
    const { rows } = await query(sql, params);
    res.json({ projects: rows });
  } catch (err) {
    next(err);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const { name, description } = validate(req.body, {
      name: { required: true, type: 'string', max: 160, label: 'Project name' },
      description: { type: 'string', max: 2000, label: 'Description' },
    });

    const project = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO projects (name, description, owner_id)
         VALUES ($1, $2, $3) RETURNING *`,
        [name, description, req.user.id]
      );
      const p = rows[0];
      // Creator automatically becomes a project admin.
      await client.query(
        `INSERT INTO project_members (project_id, user_id, role)
         VALUES ($1, $2, 'admin')`,
        [p.id, req.user.id]
      );
      return p;
    });

    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
};

export const getProject = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, u.name AS owner_name
       FROM projects p JOIN users u ON u.id = p.owner_id
       WHERE p.id = $1`,
      [req.projectId]
    );
    if (!rows[0]) throw new ApiError(404, 'Project not found.');

    const members = await query(
      `SELECT pm.id, pm.role, pm.joined_at, u.id AS user_id, u.name, u.email
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = $1
       ORDER BY pm.role DESC, u.name ASC`,
      [req.projectId]
    );

    res.json({
      project: rows[0],
      members: members.rows,
      myRole: req.membership.role,
      isProjectAdmin: req.isProjectAdmin,
    });
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { name, description } = validate(req.body, {
      name: { required: true, type: 'string', max: 160, label: 'Project name' },
      description: { type: 'string', max: 2000, label: 'Description' },
    });
    const { rows } = await query(
      `UPDATE projects SET name = $1, description = $2 WHERE id = $3 RETURNING *`,
      [name, description, req.projectId]
    );
    if (!rows[0]) throw new ApiError(404, 'Project not found.');
    res.json({ project: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    await query('DELETE FROM projects WHERE id = $1', [req.projectId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// ---- Member management (project admin only) ----

export const addMember = async (req, res, next) => {
  try {
    const { email, role } = validate(req.body, {
      email: { required: true, type: 'email', label: 'Email' },
      role: { type: 'string', oneOf: ['admin', 'member'], default: 'member', label: 'Role' },
    });

    const { rows: userRows } = await query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    if (!userRows[0]) throw new ApiError(404, 'No user found with that email. They must sign up first.');

    const user = userRows[0];
    try {
      await query(
        `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, $3)`,
        [req.projectId, user.id, role]
      );
    } catch (e) {
      if (e.code === '23505') throw new ApiError(409, 'That user is already a member.');
      throw e;
    }
    res.status(201).json({ member: { ...user, role } });
  } catch (err) {
    next(err);
  }
};

export const updateMemberRole = async (req, res, next) => {
  try {
    const { role } = validate(req.body, {
      role: { required: true, type: 'string', oneOf: ['admin', 'member'], label: 'Role' },
    });
    const userId = Number(req.params.userId);

    // Don't allow removing the last admin's privileges.
    if (role === 'member') {
      const { rows } = await query(
        `SELECT COUNT(*)::int AS c FROM project_members WHERE project_id = $1 AND role = 'admin'`,
        [req.projectId]
      );
      const { rows: target } = await query(
        `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
        [req.projectId, userId]
      );
      if (target[0]?.role === 'admin' && rows[0].c <= 1) {
        throw new ApiError(400, 'A project must have at least one admin.');
      }
    }

    const { rows } = await query(
      `UPDATE project_members SET role = $1
       WHERE project_id = $2 AND user_id = $3 RETURNING *`,
      [role, req.projectId, userId]
    );
    if (!rows[0]) throw new ApiError(404, 'Member not found.');
    res.json({ member: rows[0] });
  } catch (err) {
    next(err);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const userId = Number(req.params.userId);
    const { rows } = await query(
      `SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2`,
      [req.projectId, userId]
    );
    if (!rows[0]) throw new ApiError(404, 'Member not found.');

    if (rows[0].role === 'admin') {
      const { rows: adminCount } = await query(
        `SELECT COUNT(*)::int AS c FROM project_members WHERE project_id = $1 AND role = 'admin'`,
        [req.projectId]
      );
      if (adminCount[0].c <= 1) throw new ApiError(400, 'Cannot remove the last admin.');
    }

    await query(
      `DELETE FROM project_members WHERE project_id = $1 AND user_id = $2`,
      [req.projectId, userId]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};
