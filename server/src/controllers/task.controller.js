import { query } from '../config/db.js';
import { validate, ApiError } from '../utils/validate.js';

const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

const taskSelect = `
  SELECT t.*,
         a.name  AS assignee_name,
         a.email AS assignee_email,
         c.name  AS creator_name,
         (t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status <> 'done') AS overdue
  FROM tasks t
  LEFT JOIN users a ON a.id = t.assignee_id
  LEFT JOIN users c ON c.id = t.created_by
`;

// Verify an assignee actually belongs to the project before assigning.
const assertAssigneeIsMember = async (projectId, assigneeId) => {
  if (assigneeId == null) return;
  const { rows } = await query(
    'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
    [projectId, assigneeId]
  );
  if (!rows[0]) throw new ApiError(400, 'Assignee must be a member of this project.');
};

export const listTasks = async (req, res, next) => {
  try {
    const { status, assignee } = req.query;
    const filters = ['t.project_id = $1'];
    const params = [req.projectId];

    if (status && STATUSES.includes(status)) {
      params.push(status);
      filters.push(`t.status = $${params.length}`);
    }
    if (assignee === 'me') {
      params.push(req.user.id);
      filters.push(`t.assignee_id = $${params.length}`);
    }

    const { rows } = await query(
      `${taskSelect} WHERE ${filters.join(' AND ')}
       ORDER BY
         CASE t.status WHEN 'todo' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END,
         CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
         t.due_date NULLS LAST, t.created_at DESC`,
      params
    );
    res.json({ tasks: rows });
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const data = validate(req.body, {
      title: { required: true, type: 'string', max: 200, label: 'Title' },
      description: { type: 'string', max: 4000, label: 'Description' },
      status: { type: 'string', oneOf: STATUSES, default: 'todo', label: 'Status' },
      priority: { type: 'string', oneOf: PRIORITIES, default: 'medium', label: 'Priority' },
      assignee_id: { type: 'int', label: 'Assignee' },
      due_date: { type: 'string', max: 10, label: 'Due date' },
    });

    await assertAssigneeIsMember(req.projectId, data.assignee_id);

    const { rows } = await query(
      `INSERT INTO tasks (project_id, title, description, status, priority, assignee_id, due_date, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [
        req.projectId,
        data.title,
        data.description,
        data.status,
        data.priority,
        data.assignee_id,
        data.due_date || null,
        req.user.id,
      ]
    );

    const { rows: full } = await query(`${taskSelect} WHERE t.id = $1`, [rows[0].id]);
    res.status(201).json({ task: full[0] });
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const taskId = Number(req.params.taskId);
    const { rows: existing } = await query(
      'SELECT * FROM tasks WHERE id = $1 AND project_id = $2',
      [taskId, req.projectId]
    );
    if (!existing[0]) throw new ApiError(404, 'Task not found.');
    const task = existing[0];

    const data = validate(req.body, {
      title: { type: 'string', max: 200, label: 'Title' },
      description: { type: 'string', max: 4000, label: 'Description' },
      status: { type: 'string', oneOf: STATUSES, label: 'Status' },
      priority: { type: 'string', oneOf: PRIORITIES, label: 'Priority' },
      assignee_id: { type: 'int', label: 'Assignee' },
      due_date: { type: 'string', max: 10, label: 'Due date' },
    });

    // Permission model:
    //   Project admins can edit everything.
    //   Members can edit a task if they created it OR are the assignee,
    //   but only the status/description fields (not reassignment).
    const isOwnerOrAssignee =
      task.created_by === req.user.id || task.assignee_id === req.user.id;

    if (!req.isProjectAdmin) {
      if (!isOwnerOrAssignee) {
        throw new ApiError(403, 'You can only edit tasks you created or are assigned to.');
      }
      if (data.assignee_id !== undefined && data.assignee_id !== task.assignee_id) {
        throw new ApiError(403, 'Only project admins can reassign tasks.');
      }
    }

    if (data.assignee_id !== undefined) {
      await assertAssigneeIsMember(req.projectId, data.assignee_id);
    }

    // Merge: only overwrite provided fields.
    const merged = {
      title: data.title ?? task.title,
      description: data.description ?? task.description,
      status: data.status ?? task.status,
      priority: data.priority ?? task.priority,
      assignee_id:
        data.assignee_id !== undefined ? data.assignee_id : task.assignee_id,
      due_date: data.due_date !== undefined ? data.due_date || null : task.due_date,
    };

    await query(
      `UPDATE tasks SET title=$1, description=$2, status=$3, priority=$4,
                        assignee_id=$5, due_date=$6, updated_at=NOW()
       WHERE id=$7`,
      [
        merged.title,
        merged.description,
        merged.status,
        merged.priority,
        merged.assignee_id,
        merged.due_date,
        taskId,
      ]
    );

    const { rows: full } = await query(`${taskSelect} WHERE t.id = $1`, [taskId]);
    res.json({ task: full[0] });
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const taskId = Number(req.params.taskId);
    const { rows } = await query(
      'SELECT created_by FROM tasks WHERE id = $1 AND project_id = $2',
      [taskId, req.projectId]
    );
    if (!rows[0]) throw new ApiError(404, 'Task not found.');

    if (!req.isProjectAdmin && rows[0].created_by !== req.user.id) {
      throw new ApiError(403, 'Only the creator or a project admin can delete this task.');
    }

    await query('DELETE FROM tasks WHERE id = $1', [taskId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};
