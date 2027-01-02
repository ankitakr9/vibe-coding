import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';

type UserRole = 'ROLE_ADMIN' | 'ROLE_DEVELOPER' | 'ROLE_REPORTER';
type BugStatus = 'OPEN' | 'IN_PROGRESS' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
type BugPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

interface StoredUser {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  title: string;
  active: boolean;
  createdAt: string;
}

interface StoredProject {
  id: number;
  code: string;
  name: string;
  description: string;
  leadId: number | null;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

interface StoredComment {
  id: number;
  bugId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

interface StoredHistory {
  id: number;
  bugId: number;
  actorName: string;
  field: string;
  oldValue: string;
  newValue: string;
  createdAt: string;
}

interface StoredBug {
  id: number;
  bugKey: string;
  title: string;
  description: string;
  stepsToReproduce: string;
  environment: string;
  status: BugStatus;
  priority: BugPriority;
  projectId: number;
  reporterId: number;
  assigneeId: number | null;
  createdAt: string;
  updatedAt: string;
  comments: StoredComment[];
  history: StoredHistory[];
}

interface DatabaseState {
  nextUserId: number;
  nextProjectId: number;
  nextBugId: number;
  nextCommentId: number;
  nextHistoryId: number;
  users: StoredUser[];
  projects: StoredProject[];
  bugs: StoredBug[];
}

interface SessionRecord {
  userId: number;
  expiresAt: number;
}

interface AuthedRequest extends Request {
  currentUser?: StoredUser;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'tracevault-db.json');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const sessions = new Map<string, SessionRecord>();

const VALID_STATUSES: BugStatus[] = ['OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];
const VALID_PRIORITIES: BugPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const VALID_ROLES: UserRole[] = ['ROLE_ADMIN', 'ROLE_DEVELOPER', 'ROLE_REPORTER'];

const STATUS_LABELS: Record<BugStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const PRIORITY_LABELS: Record<BugPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hexHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function toSafeUser(user: StoredUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    title: user.title,
    active: user.active,
    createdAt: user.createdAt,
  };
}

function daysAgoIso(days: number, hoursOffset = 0): string {
  return new Date(Date.now() - (days * 24 + hoursOffset) * 3600 * 1000).toISOString();
}

function createInitialState(): DatabaseState {
  const users: StoredUser[] = [
    {
      id: 1,
      fullName: 'Elena Rostova',
      email: 'admin@tracevault.dev',
      passwordHash: hashPassword('Admin@123'),
      role: 'ROLE_ADMIN',
      title: 'Engineering Director',
      active: true,
      createdAt: daysAgoIso(90),
    },
    {
      id: 2,
      fullName: 'Maya Lin',
      email: 'maya.lin@tracevault.dev',
      passwordHash: hashPassword('Dev@1234'),
      role: 'ROLE_DEVELOPER',
      title: 'Staff Backend Engineer',
      active: true,
      createdAt: daysAgoIso(75),
    },
    {
      id: 3,
      fullName: 'Devon Brooks',
      email: 'devon.brooks@tracevault.dev',
      passwordHash: hashPassword('Dev@1234'),
      role: 'ROLE_DEVELOPER',
      title: 'Platform Engineer',
      active: true,
      createdAt: daysAgoIso(60),
    },
    {
      id: 4,
      fullName: 'Priya Nair',
      email: 'priya.nair@tracevault.dev',
      passwordHash: hashPassword('Dev@1234'),
      role: 'ROLE_DEVELOPER',
      title: 'Frontend Engineer',
      active: true,
      createdAt: daysAgoIso(48),
    },
    {
      id: 5,
      fullName: 'Jordan Kim',
      email: 'jordan.kim@tracevault.dev',
      passwordHash: hashPassword('Rep@1234'),
      role: 'ROLE_REPORTER',
      title: 'QA Analyst',
      active: true,
      createdAt: daysAgoIso(40),
    },
  ];

  const projects: StoredProject[] = [
    {
      id: 1,
      code: 'CORE',
      name: 'Core Ledger API',
      description: 'Transaction settlement, reconciliation jobs, and double-entry posting services.',
      leadId: 2,
      status: 'ACTIVE',
      createdAt: daysAgoIso(85),
      updatedAt: daysAgoIso(4),
    },
    {
      id: 2,
      code: 'PORTAL',
      name: 'Customer Portal',
      description: 'Web workspace for billing statements, access roles, and export schedules.',
      leadId: 4,
      status: 'ACTIVE',
      createdAt: daysAgoIso(70),
      updatedAt: daysAgoIso(2),
    },
    {
      id: 3,
      code: 'AUTH',
      name: 'Identity & Security',
      description: 'Session management, BCrypt credential handling, and role-based access controls.',
      leadId: 3,
      status: 'ACTIVE',
      createdAt: daysAgoIso(65),
      updatedAt: daysAgoIso(1),
    },
  ];

  const bugs: StoredBug[] = [
    {
      id: 101,
      bugKey: 'CORE-101',
      title: 'Duplicate settlement entry created during retry after timeout',
      description: 'When the upstream bank gateway returns HTTP 504 on commit, the retry worker submits a second ledger posting instead of checking the idempotency key in MySQL.',
      stepsToReproduce: '1. Trigger payout batch with simulated 504 on first POST.\n2. Allow scheduled retry to execute.\n3. Query ledger_entries by batch_id — two rows appear.',
      environment: 'Staging · Java 17 / MySQL 8.0.36',
      status: 'IN_PROGRESS',
      priority: 'CRITICAL',
      projectId: 1,
      reporterId: 5,
      assigneeId: 2,
      createdAt: daysAgoIso(6),
      updatedAt: daysAgoIso(0, 3),
      comments: [
        {
          id: 1,
          bugId: 101,
          authorId: 2,
          authorName: 'Maya Lin',
          authorRole: 'ROLE_DEVELOPER',
          body: 'Reproduced locally. The unique constraint on idempotency_key was missing from the retry table migration.',
          createdAt: daysAgoIso(2),
        },
      ],
      history: [
        {
          id: 1,
          bugId: 101,
          actorName: 'Elena Rostova',
          field: 'Assignee',
          oldValue: 'Unassigned',
          newValue: 'Maya Lin',
          createdAt: daysAgoIso(5),
        },
        {
          id: 2,
          bugId: 101,
          actorName: 'Maya Lin',
          field: 'Status',
          oldValue: 'Open',
          newValue: 'In Progress',
          createdAt: daysAgoIso(2),
        },
      ],
    },
    {
      id: 102,
      bugKey: 'AUTH-102',
      title: 'Remember-me session cookie persists after role downgrade',
      description: 'Demoting a user from ROLE_ADMIN to ROLE_DEVELOPER does not invalidate active HTTP sessions until manual logout or TTL expiry.',
      stepsToReproduce: '1. Sign in as admin in Browser A.\n2. In Browser B, update role to ROLE_DEVELOPER.\n3. Refresh /admin/projects in Browser A — page still loads.',
      environment: 'Staging · Spring Security 6.2',
      status: 'OPEN',
      priority: 'HIGH',
      projectId: 3,
      reporterId: 5,
      assigneeId: 3,
      createdAt: daysAgoIso(4),
      updatedAt: daysAgoIso(1),
      comments: [],
      history: [
        {
          id: 3,
          bugId: 102,
          actorName: 'Jordan Kim',
          field: 'Created',
          oldValue: '-',
          newValue: 'AUTH-102',
          createdAt: daysAgoIso(4),
        },
      ],
    },
    {
      id: 103,
      bugKey: 'PORTAL-103',
      title: 'CSV export truncates multi-line descriptions with quotes',
      description: 'Statement dispute exports omit closing quotation marks when notes contain newline characters, causing column shifting in Excel.',
      stepsToReproduce: '1. Add a dispute note containing two lines.\n2. Click Export CSV on monthly view.\n3. Open file in Excel or LibreOffice Calc.',
      environment: 'Production · Chrome 124 / macOS',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      projectId: 2,
      reporterId: 5,
      assigneeId: 4,
      createdAt: daysAgoIso(8),
      updatedAt: daysAgoIso(0, 8),
      comments: [
        {
          id: 2,
          bugId: 103,
          authorId: 4,
          authorName: 'Priya Nair',
          authorRole: 'ROLE_DEVELOPER',
          body: 'Updated escaping helper to wrap fields containing CR/LF, commas, or double quotes per RFC 4180. Ready for QA verification.',
          createdAt: daysAgoIso(0, 8),
        },
      ],
      history: [
        {
          id: 4,
          bugId: 103,
          actorName: 'Priya Nair',
          field: 'Status',
          oldValue: 'In Progress',
          newValue: 'In Review',
          createdAt: daysAgoIso(0, 8),
        },
      ],
    },
    {
      id: 104,
      bugKey: 'CORE-104',
      title: 'LazyInitializationException on project summary endpoint',
      description: 'With spring.jpa.open-in-view=false, rendering the project detail Thymeleaf view fails when accessing uninitialized lead entity fields.',
      stepsToReproduce: '1. Open /admin/projects with a project that has a lead assigned.\n2. Inspect server logs for LazyInitializationException.',
      environment: 'Development · Hibernate 6.4',
      status: 'RESOLVED',
      priority: 'HIGH',
      projectId: 1,
      reporterId: 2,
      assigneeId: 2,
      createdAt: daysAgoIso(11),
      updatedAt: daysAgoIso(3),
      comments: [
        {
          id: 3,
          bugId: 104,
          authorId: 2,
          authorName: 'Maya Lin',
          authorRole: 'ROLE_DEVELOPER',
          body: 'Added JOIN FETCH p.lead to the repository query inside a read-only transactional method.',
          createdAt: daysAgoIso(3),
        },
      ],
      history: [
        {
          id: 5,
          bugId: 104,
          actorName: 'Maya Lin',
          field: 'Status',
          oldValue: 'In Review',
          newValue: 'Resolved',
          createdAt: daysAgoIso(3),
        },
      ],
    },
    {
      id: 105,
      bugKey: 'PORTAL-105',
      title: 'Date filter resets when switching pagination pages',
      description: 'Navigating from page 1 to page 2 in the invoices ledger drops the selected startDate and endDate query parameters.',
      stepsToReproduce: '1. Set date range to last 30 days.\n2. Click page 2 link at bottom of table.\n3. Observe date inputs revert to empty.',
      environment: 'Production · Firefox 125',
      status: 'OPEN',
      priority: 'MEDIUM',
      projectId: 2,
      reporterId: 5,
      assigneeId: null,
      createdAt: daysAgoIso(2),
      updatedAt: daysAgoIso(2),
      comments: [],
      history: [
        {
          id: 6,
          bugId: 105,
          actorName: 'Jordan Kim',
          field: 'Created',
          oldValue: '-',
          newValue: 'PORTAL-105',
          createdAt: daysAgoIso(2),
        },
      ],
    },
    {
      id: 106,
      bugKey: 'AUTH-106',
      title: 'Password reset token table missing index on expires_at',
      description: 'Nightly cleanup job runs a full table scan on password_reset_tokens during high-traffic maintenance windows.',
      stepsToReproduce: '1. Run EXPLAIN DELETE FROM password_reset_tokens WHERE expires_at < NOW().\n2. Observe type=ALL scan.',
      environment: 'Staging · MySQL 8.0.36',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      projectId: 3,
      reporterId: 3,
      assigneeId: 3,
      createdAt: daysAgoIso(9),
      updatedAt: daysAgoIso(1, 5),
      comments: [],
      history: [
        {
          id: 7,
          bugId: 106,
          actorName: 'Devon Brooks',
          field: 'Status',
          oldValue: 'Open',
          newValue: 'In Progress',
          createdAt: daysAgoIso(1, 5),
        },
      ],
    },
    {
      id: 107,
      bugKey: 'CORE-107',
      title: 'Currency rounding discrepancy for JPY zero-decimal totals',
      description: 'Tax calculation rounds Japanese Yen line items using two decimal places before truncating, creating a 1 JPY mismatch on batch totals.',
      stepsToReproduce: '1. Create invoice with 3 items at 333 JPY and 10% tax.\n2. Compare line sum against invoice header total.',
      environment: 'Production · Java 17',
      status: 'OPEN',
      priority: 'HIGH',
      projectId: 1,
      reporterId: 5,
      assigneeId: null,
      createdAt: daysAgoIso(1),
      updatedAt: daysAgoIso(1),
      comments: [],
      history: [
        {
          id: 8,
          bugId: 107,
          actorName: 'Jordan Kim',
          field: 'Created',
          oldValue: '-',
          newValue: 'CORE-107',
          createdAt: daysAgoIso(1),
        },
      ],
    },
    {
      id: 108,
      bugKey: 'PORTAL-108',
      title: 'Header dropdown clips on 1280px laptop viewport',
      description: 'When viewing the account menu at 1280px width with a long organization name, the right edge of the popover sits outside the scroll container.',
      stepsToReproduce: '1. Resize viewport to 1280x720.\n2. Open user menu in top bar.',
      environment: 'Production · Safari 17.4',
      status: 'CLOSED',
      priority: 'LOW',
      projectId: 2,
      reporterId: 4,
      assigneeId: 4,
      createdAt: daysAgoIso(18),
      updatedAt: daysAgoIso(7),
      comments: [],
      history: [
        {
          id: 9,
          bugId: 108,
          actorName: 'Elena Rostova',
          field: 'Status',
          oldValue: 'Resolved',
          newValue: 'Closed',
          createdAt: daysAgoIso(7),
        },
      ],
    },
    {
      id: 109,
      bugKey: 'AUTH-109',
      title: 'Account lockout counter does not reset after successful login',
      description: 'Two failed sign-ins followed by a valid sign-in still leave failed_attempts at 2, causing premature lockout after one future typo.',
      stepsToReproduce: '1. Fail password twice.\n2. Sign in successfully.\n3. Sign out and fail once — account locks.',
      environment: 'Staging · Spring Security 6.2',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      projectId: 3,
      reporterId: 5,
      assigneeId: 3,
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(0, 12),
      comments: [],
      history: [
        {
          id: 10,
          bugId: 109,
          actorName: 'Devon Brooks',
          field: 'Status',
          oldValue: 'In Progress',
          newValue: 'In Review',
          createdAt: daysAgoIso(0, 12),
        },
      ],
    },
  ];

  return {
    nextUserId: 6,
    nextProjectId: 4,
    nextBugId: 110,
    nextCommentId: 4,
    nextHistoryId: 11,
    users,
    projects,
    bugs,
  };
}

function loadDatabase(): DatabaseState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw) as DatabaseState;
    }
  } catch {
    // Fall back to fresh seeded state if file is unreadable.
  }
  const fresh = createInitialState();
  saveDatabase(fresh);
  return fresh;
}

function saveDatabase(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

const db = loadDatabase();

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    sessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const user = db.users.find((u) => u.id === session.userId && u.active);
  if (!user) {
    sessions.delete(token);
    res.status(401).json({ error: 'Account is inactive or unavailable.' });
    return;
  }
  req.currentUser = user;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser || !roles.includes(req.currentUser.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}

function parsePositiveInt(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const val = Number(raw.trim());
    return Number.isInteger(val) && val > 0 ? val : null;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Auth routes
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
    res.json({ token, user: toSafeUser(user) });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : 'QA Reporter';

    if (fullName.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Provide a valid name, email, and password (minimum 6 characters).' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user: StoredUser = {
      id: db.nextUserId++,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role: 'ROLE_REPORTER',
      title,
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDatabase(db);

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
    res.status(201).json({ token, user: toSafeUser(user) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: toSafeUser(req.currentUser!) });
  });

  // Dashboard summary
  app.get('/api/dashboard', requireAuth, (_req: Request, res: Response) => {
    const summary = {
      totalBugs: db.bugs.length,
      openCount: db.bugs.filter((b) => b.status === 'OPEN').length,
      inProgressCount: db.bugs.filter((b) => b.status === 'IN_PROGRESS').length,
      inReviewCount: db.bugs.filter((b) => b.status === 'IN_REVIEW').length,
      resolvedCount: db.bugs.filter((b) => b.status === 'RESOLVED').length,
      closedCount: db.bugs.filter((b) => b.status === 'CLOSED').length,
      criticalCount: db.bugs.filter((b) => b.priority === 'CRITICAL' && b.status !== 'CLOSED' && b.status !== 'RESOLVED').length,
      unassignedCount: db.bugs.filter((b) => b.assigneeId === null && b.status !== 'CLOSED').length,
      activeProjects: db.projects.filter((p) => p.status === 'ACTIVE').length,
      developerCount: db.users.filter((u) => u.active && (u.role === 'ROLE_DEVELOPER' || u.role === 'ROLE_ADMIN')).length,
    };
    res.json({ summary });
  });

  // Users
  app.get('/api/users', requireAuth, (_req: Request, res: Response) => {
    res.json({ users: db.users.map(toSafeUser) });
  });

  app.post('/api/users', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : 'Software Engineer';
    const role = VALID_ROLES.includes(req.body?.role) ? (req.body.role as UserRole) : 'ROLE_DEVELOPER';

    if (fullName.length < 2 || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
      return;
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Email is already registered.' });
      return;
    }
    const created: StoredUser = {
      id: db.nextUserId++,
      fullName,
      email,
      passwordHash: hashPassword(password),
      role,
      title,
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    saveDatabase(db);
    res.status(201).json({ user: toSafeUser(created) });
  });

  app.patch('/api/users/:id', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const user = id ? db.users.find((u) => u.id === id) : undefined;
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (typeof req.body?.role === 'string' && VALID_ROLES.includes(req.body.role as UserRole)) {
      user.role = req.body.role as UserRole;
    }
    if (typeof req.body?.active === 'boolean') {
      if (user.id === req.currentUser!.id && !req.body.active) {
        res.status(400).json({ error: 'You cannot deactivate your own account.' });
        return;
      }
      user.active = req.body.active;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      user.title = req.body.title.trim();
    }
    saveDatabase(db);
    res.json({ user: toSafeUser(user) });
  });

  // Projects
  app.get('/api/projects', requireAuth, (_req: Request, res: Response) => {
    res.json({ projects: db.projects });
  });

  app.post('/api/projects', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const leadId = req.body?.leadId ? parsePositiveInt(req.body.leadId) : null;

    if (code.length < 2 || code.length > 10 || name.length < 2) {
      res.status(400).json({ error: 'Project code (2–10 alphanumeric chars) and name are required.' });
      return;
    }
    if (db.projects.some((p) => p.code.toUpperCase() === code)) {
      res.status(409).json({ error: `Project key "${code}" is already in use.` });
      return;
    }
    const now = new Date().toISOString();
    const project: StoredProject = {
      id: db.nextProjectId++,
      code,
      name,
      description: description || 'Software development project.',
      leadId: leadId && db.users.some((u) => u.id === leadId) ? leadId : null,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };
    db.projects.push(project);
    saveDatabase(db);
    res.status(201).json({ project });
  });

  app.patch('/api/projects/:id', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const project = id ? db.projects.find((p) => p.id === id) : undefined;
    if (!project) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim().length >= 2) {
      project.name = req.body.name.trim();
    }
    if (typeof req.body?.description === 'string') {
      project.description = req.body.description.trim();
    }
    if ('leadId' in req.body) {
      const nextLead = req.body.leadId ? parsePositiveInt(req.body.leadId) : null;
      project.leadId = nextLead && db.users.some((u) => u.id === nextLead) ? nextLead : null;
    }
    if (req.body?.status === 'ACTIVE' || req.body?.status === 'ARCHIVED') {
      project.status = req.body.status;
    }
    project.updatedAt = new Date().toISOString();
    saveDatabase(db);
    res.json({ project });
  });

  app.delete('/api/projects/:id', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const idx = id ? db.projects.findIndex((p) => p.id === id) : -1;
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const bugCount = db.bugs.filter((b) => b.projectId === id).length;
    if (bugCount > 0) {
      res.status(409).json({ error: `Cannot delete project while ${bugCount} tracked bug(s) reference it. Archive it instead.` });
      return;
    }
    db.projects.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Bugs
  app.get('/api/bugs', requireAuth, (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' && VALID_STATUSES.includes(req.query.status as BugStatus)
      ? (req.query.status as BugStatus)
      : null;
    const priority = typeof req.query.priority === 'string' && VALID_PRIORITIES.includes(req.query.priority as BugPriority)
      ? (req.query.priority as BugPriority)
      : null;
    const projectId = parsePositiveInt(req.query.projectId);
    const assigneeFilter = typeof req.query.assigneeId === 'string' ? req.query.assigneeId : '';

    const filtered = db.bugs
      .filter((bug) => {
        if (status && bug.status !== status) return false;
        if (priority && bug.priority !== priority) return false;
        if (projectId && bug.projectId !== projectId) return false;
        if (assigneeFilter === 'unassigned' && bug.assigneeId !== null) return false;
        if (assigneeFilter && assigneeFilter !== 'unassigned') {
          const parsedAssignee = parsePositiveInt(assigneeFilter);
          if (parsedAssignee && bug.assigneeId !== parsedAssignee) return false;
        }
        if (q) {
          const matchKey = bug.bugKey.toLowerCase().includes(q);
          const matchId = String(bug.id) === q.replace(/^#/, '');
          const matchTitle = bug.title.toLowerCase().includes(q);
          const matchDesc = bug.description.toLowerCase().includes(q);
          if (!matchKey && !matchId && !matchTitle && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    res.json({ bugs: filtered });
  });

  app.get('/api/bugs/:id', requireAuth, (req: Request, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const bug = id ? db.bugs.find((b) => b.id === id) : undefined;
    if (!bug) {
      res.status(404).json({ error: 'Bug not found.' });
      return;
    }
    res.json({ bug });
  });

  app.post('/api/bugs', requireAuth, (req: AuthedRequest, res: Response) => {
    const projectId = parsePositiveInt(req.body?.projectId);
    const project = projectId ? db.projects.find((p) => p.id === projectId) : undefined;
    if (!project) {
      res.status(400).json({ error: 'Please select a valid project.' });
      return;
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const stepsToReproduce = typeof req.body?.stepsToReproduce === 'string' ? req.body.stepsToReproduce.trim() : '';
    const environment = typeof req.body?.environment === 'string' && req.body.environment.trim()
      ? req.body.environment.trim()
      : 'Production';
    const priority = VALID_PRIORITIES.includes(req.body?.priority) ? (req.body.priority as BugPriority) : 'MEDIUM';
    const assigneeId = req.body?.assigneeId ? parsePositiveInt(req.body.assigneeId) : null;
    const validAssignee = assigneeId && db.users.some((u) => u.id === assigneeId && u.active) ? assigneeId : null;

    if (title.length < 4 || description.length < 4) {
      res.status(400).json({ error: 'Title and description must be at least 4 characters.' });
      return;
    }

    const id = db.nextBugId++;
    const now = new Date().toISOString();
    const bugKey = `${project.code}-${id}`;
    const bug: StoredBug = {
      id,
      bugKey,
      title,
      description,
      stepsToReproduce: stepsToReproduce || 'Not specified.',
      environment,
      status: 'OPEN',
      priority,
      projectId: project.id,
      reporterId: req.currentUser!.id,
      assigneeId: validAssignee,
      createdAt: now,
      updatedAt: now,
      comments: [],
      history: [
        {
          id: db.nextHistoryId++,
          bugId: id,
          actorName: req.currentUser!.fullName,
          field: 'Created',
          oldValue: '-',
          newValue: bugKey,
          createdAt: now,
        },
      ],
    };
    db.bugs.unshift(bug);
    saveDatabase(db);
    res.status(201).json({ bug });
  });

  app.patch('/api/bugs/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const bug = id ? db.bugs.find((b) => b.id === id) : undefined;
    if (!bug) {
      res.status(404).json({ error: 'Bug not found.' });
      return;
    }

    const actor = req.currentUser!;
    const canTriage = actor.role === 'ROLE_ADMIN' || actor.role === 'ROLE_DEVELOPER';
    const isReporterOwner = bug.reporterId === actor.id;
    const now = new Date().toISOString();

    if ('status' in req.body || 'assigneeId' in req.body) {
      if (!canTriage) {
        res.status(403).json({ error: 'Only Developers and Admins can update status or assign developers.' });
        return;
      }
    }

    if (typeof req.body?.status === 'string' && VALID_STATUSES.includes(req.body.status as BugStatus)) {
      const nextStatus = req.body.status as BugStatus;
      if (bug.status !== nextStatus) {
        bug.history.unshift({
          id: db.nextHistoryId++,
          bugId: bug.id,
          actorName: actor.fullName,
          field: 'Status',
          oldValue: STATUS_LABELS[bug.status],
          newValue: STATUS_LABELS[nextStatus],
          createdAt: now,
        });
        bug.status = nextStatus;
      }
    }

    if ('assigneeId' in req.body) {
      const nextId = req.body.assigneeId ? parsePositiveInt(req.body.assigneeId) : null;
      const validNext = nextId ? db.users.find((u) => u.id === nextId && u.active) : undefined;
      const resolvedNextId = validNext ? validNext.id : null;
      if (bug.assigneeId !== resolvedNextId) {
        const oldUser = bug.assigneeId ? db.users.find((u) => u.id === bug.assigneeId) : undefined;
        bug.history.unshift({
          id: db.nextHistoryId++,
          bugId: bug.id,
          actorName: actor.fullName,
          field: 'Assignee',
          oldValue: oldUser ? oldUser.fullName : 'Unassigned',
          newValue: validNext ? validNext.fullName : 'Unassigned',
          createdAt: now,
        });
        bug.assigneeId = resolvedNextId;
      }
    }

    if (typeof req.body?.priority === 'string' && VALID_PRIORITIES.includes(req.body.priority as BugPriority)) {
      if (!canTriage && !isReporterOwner) {
        res.status(403).json({ error: 'You cannot modify priority on this issue.' });
        return;
      }
      const nextPriority = req.body.priority as BugPriority;
      if (bug.priority !== nextPriority) {
        bug.history.unshift({
          id: db.nextHistoryId++,
          bugId: bug.id,
          actorName: actor.fullName,
          field: 'Priority',
          oldValue: PRIORITY_LABELS[bug.priority],
          newValue: PRIORITY_LABELS[nextPriority],
          createdAt: now,
        });
        bug.priority = nextPriority;
      }
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 4) {
      if (!canTriage && !isReporterOwner) {
        res.status(403).json({ error: 'You cannot edit this issue.' });
        return;
      }
      bug.title = req.body.title.trim();
    }
    if (typeof req.body?.description === 'string' && req.body.description.trim().length >= 4) {
      if (!canTriage && !isReporterOwner) {
        res.status(403).json({ error: 'You cannot edit this issue.' });
        return;
      }
      bug.description = req.body.description.trim();
    }
    if (typeof req.body?.stepsToReproduce === 'string') {
      bug.stepsToReproduce = req.body.stepsToReproduce.trim();
    }
    if (typeof req.body?.environment === 'string' && req.body.environment.trim()) {
      bug.environment = req.body.environment.trim();
    }

    bug.updatedAt = now;
    saveDatabase(db);
    res.json({ bug });
  });

  app.delete('/api/bugs/:id', requireAuth, requireRole('ROLE_ADMIN'), (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const idx = id ? db.bugs.findIndex((b) => b.id === id) : -1;
    if (idx === -1) {
      res.status(404).json({ error: 'Bug not found.' });
      return;
    }
    db.bugs.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.post('/api/bugs/:id/comments', requireAuth, (req: AuthedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    const bug = id ? db.bugs.find((b) => b.id === id) : undefined;
    if (!bug) {
      res.status(404).json({ error: 'Bug not found.' });
      return;
    }
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body) {
      res.status(400).json({ error: 'Comment text cannot be empty.' });
      return;
    }
    const actor = req.currentUser!;
    const comment: StoredComment = {
      id: db.nextCommentId++,
      bugId: bug.id,
      authorId: actor.id,
      authorName: actor.fullName,
      authorRole: actor.role,
      body,
      createdAt: new Date().toISOString(),
    };
    bug.comments.push(comment);
    bug.updatedAt = comment.createdAt;
    saveDatabase(db);
    res.status(201).json({ comment, bug });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TraceVault server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
