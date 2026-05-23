import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { signToken } from '../utils/jwt.js';
import { validate, ApiError } from '../utils/validate.js';

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
});

export const signup = async (req, res, next) => {
  try {
    const { name, email, password } = validate(req.body, {
      name: { required: true, type: 'string', max: 120, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', min: 6, max: 128, label: 'Password' },
    });

    const exists = await query('SELECT 1 FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists.rowCount > 0) throw new ApiError(409, 'An account with this email already exists.');

    const password_hash = await bcrypt.hash(password, 10);

    // First user to ever register becomes a global admin so the app is usable.
    const { rows: countRows } = await query('SELECT COUNT(*)::int AS c FROM users');
    const role = countRows[0].c === 0 ? 'admin' : 'member';

    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email.toLowerCase(), password_hash, role]
    );

    const user = rows[0];
    const token = signToken({ id: user.id });
    res.status(201).json({ user: publicUser(user), token });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = validate(req.body, {
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', label: 'Password' },
    });

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = rows[0];
    if (!user) throw new ApiError(401, 'Incorrect email or password.');

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) throw new ApiError(401, 'Incorrect email or password.');

    const token = signToken({ id: user.id });
    res.json({ user: publicUser(user), token });
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res) => {
  res.json({ user: req.user });
};

// Used to populate assignee/member pickers.
export const listUsers = async (_req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, email, role FROM users ORDER BY name ASC'
    );
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
};
