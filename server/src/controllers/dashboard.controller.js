import { query } from '../config/db.js';

/**
 * Dashboard summary scoped to what the user can see.
 * Global admins get platform-wide numbers; members get numbers
 * limited to projects they belong to.
 */
export const getDashboard = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';

    // Restrict to the projects this user can access.
    const projectScope = isAdmin
      ? 'SELECT id FROM projects'
      : 'SELECT project_id AS id FROM project_members WHERE user_id = $SCOPE';

    const scopeParam = isAdmin ? [] : [req.user.id];
    const scopeSql = projectScope.replace('$SCOPE', '$1');

    // Status breakdown.
    const statusCounts = await query(
      `SELECT t.status, COUNT(*)::int AS count
       FROM tasks t
       WHERE t.project_id IN (${scopeSql})
       GROUP BY t.status`,
      scopeParam
    );

    const counts = { todo: 0, in_progress: 0, done: 0 };
    statusCounts.rows.forEach((r) => {
      counts[r.status] = r.count;
    });
    const total = counts.todo + counts.in_progress + counts.done;

    // Overdue (not done, past due).
    const overdue = await query(
      `SELECT COUNT(*)::int AS count
       FROM tasks t
       WHERE t.project_id IN (${scopeSql})
         AND t.due_date IS NOT NULL
         AND t.due_date < CURRENT_DATE
         AND t.status <> 'done'`,
      scopeParam
    );

    // Tasks assigned to me (always personal).
    const mine = await query(
      `SELECT COUNT(*)::int AS count
       FROM tasks t
       WHERE t.assignee_id = $1 AND t.status <> 'done'`,
      [req.user.id]
    );

    // Project count in scope.
    const projectCount = await query(
      `SELECT COUNT(*)::int AS count FROM (${scopeSql}) s`,
      scopeParam
    );

    // My upcoming/overdue tasks list (next 8), with project name.
    const myTasks = await query(
      `SELECT t.id, t.title, t.status, t.priority, t.due_date, t.project_id,
              p.name AS project_name,
              (t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE AND t.status <> 'done') AS overdue
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.assignee_id = $1 AND t.status <> 'done'
       ORDER BY t.due_date NULLS LAST,
                CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END
       LIMIT 8`,
      [req.user.id]
    );

    res.json({
      stats: {
        total,
        todo: counts.todo,
        in_progress: counts.in_progress,
        done: counts.done,
        overdue: overdue.rows[0].count,
        assignedToMe: mine.rows[0].count,
        projects: projectCount.rows[0].count,
        completionRate: total > 0 ? Math.round((counts.done / total) * 100) : 0,
      },
      myTasks: myTasks.rows,
    });
  } catch (err) {
    next(err);
  }
};
