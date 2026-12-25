import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pool } from '../db/pool.js';

const scrypt = promisify(scryptCallback);
const SESSION_DAYS = 7;
const PASSWORD_MIN_LENGTH = 12;

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex');
}
async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `scrypt:${salt.toString('hex')}:${Buffer.from(derived).toString('hex')}`;
}
async function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored || '').split(':');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = Buffer.from(await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
function newSessionToken() {
  return randomBytes(32).toString('base64url');
}
async function issueSession(client, userId) {
  const token = newSessionToken();
  await client.query(
    `INSERT INTO auth_sessions(user_id, token_hash, expires_at) VALUES ($1, $2, now() + ($3 * interval '1 day'))`,
    [userId, tokenHash(token), SESSION_DAYS]
  );
  return token;
}
function slugBase(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 42) || 'workspace';
}

export async function register(req, res, next) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const displayName = String(req.body?.displayName || '').trim();
  const workspaceName = String(req.body?.workspaceName || '').trim();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < PASSWORD_MIN_LENGTH || password.length > 128 ||
      !displayName || displayName.length > 100 || !workspaceName || workspaceName.length > 100) {
    return res.status(400).json({ error: { code: 'INVALID_REGISTRATION', message: 'Provide a valid email, a password of at least 12 characters, your name and a workspace name.' } });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const passwordHash = await hashPassword(password);
    const userResult = await client.query(
      'INSERT INTO users(email, password_hash, display_name, status) VALUES ($1, $2, $3, \'active\') RETURNING id, email, display_name',
      [email, passwordHash, displayName]
    );
    const user = userResult.rows[0];
    const base = slugBase(workspaceName);
    const slug = `${base}-${randomBytes(3).toString('hex')}`;
    const workspaceResult = await client.query(
      'INSERT INTO workspaces(name, slug, created_by) VALUES ($1, $2, $3) RETURNING id, name',
      [workspaceName, slug, user.id]
    );
    const workspace = workspaceResult.rows[0];
    const membershipResult = await client.query(
      'INSERT INTO workspace_memberships(workspace_id, user_id, role, status, joined_at) VALUES ($1, $2, \'owner\', \'active\', now()) RETURNING id',
      [workspace.id, user.id]
    );
    const token = await issueSession(client, user.id);
    await client.query(
      'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1, $2, \'auth.register\', \'workspace\', $3)',
      [workspace.id, user.id, workspace.id]
    );
    await client.query('COMMIT');
    return res.status(201).json({ data: { user, workspace, membershipId: membershipResult.rows[0].id, token, expiresIn: SESSION_DAYS * 86400 } });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ error: { code: 'ACCOUNT_EXISTS', message: 'An account with this email already exists.' } });
    return next(error);
  } finally {
    client.release();
  }
}

export async function login(req, res, next) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password || password.length > 128) {
    return res.status(400).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Enter your email and password.' } });
  }
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.display_name, u.password_hash
       FROM users u WHERE u.email = $1 AND u.status = 'active'`,
      [email]
    );
    const user = result.rows[0];
    const valid = await verifyPassword(password, user?.password_hash);
    if (!user || !valid) return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const memberships = await client.query(
        `SELECT w.id, w.name, wm.id AS membership_id, wm.role
         FROM workspace_memberships wm JOIN workspaces w ON w.id = wm.workspace_id
         WHERE wm.user_id = $1 AND wm.status = 'active' AND w.status = 'active'
         ORDER BY wm.created_at ASC LIMIT 1`,
        [user.id]
      );
      const membership = memberships.rows[0];
      if (!membership) {
        await client.query('ROLLBACK');
        return res.status(403).json({ error: { code: 'NO_ACTIVE_WORKSPACE', message: 'No active workspace is available for this account.' } });
      }
      const token = await issueSession(client, user.id);
      await client.query(
        'INSERT INTO security_audit_events(workspace_id, actor_user_id, action, target_type, target_id) VALUES ($1, $2, \'auth.login\', \'user\', $2)',
        [membership.id, user.id]
      );
      await client.query('COMMIT');
      return res.json({ data: { user: { id: user.id, email: user.email, displayName: user.display_name }, workspace: { id: membership.id, name: membership.name }, membershipId: membership.membership_id, role: membership.role, token, expiresIn: SESSION_DAYS * 86400 } });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) { return next(error); }
}

export async function authenticate(req, res, next) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || token.length > 200) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign-in is required.' } });
  try {
    const result = await pool.query(
      `SELECT u.id AS user_id, u.email, u.display_name, s.id AS session_id,
              wm.workspace_id, wm.id AS membership_id, wm.role, wm.status AS membership_status
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id AND u.status = 'active'
       JOIN workspace_memberships wm ON wm.user_id = u.id AND wm.status = 'active'
       JOIN workspaces w ON w.id = wm.workspace_id AND w.status = 'active'
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now()
       ORDER BY wm.created_at ASC LIMIT 1`,
      [tokenHash(token)]
    );
    if (!result.rowCount) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Session is invalid or expired.' } });
    const row = result.rows[0];
    req.auth = { userId: row.user_id, email: row.email, displayName: row.display_name, sessionId: row.session_id, workspaceId: row.workspace_id, membershipId: row.membership_id, role: row.role, membershipStatus: row.membership_status };
    await pool.query('UPDATE auth_sessions SET last_seen_at = now() WHERE id = $1', [row.session_id]);
    return next();
  } catch (error) { return next(error); }
}

export async function logout(req, res, next) {
  const header = String(req.headers.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return res.status(204).end();
  try {
    await pool.query('UPDATE auth_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [tokenHash(token)]);
    return res.status(204).end();
  } catch (error) { return next(error); }
}
