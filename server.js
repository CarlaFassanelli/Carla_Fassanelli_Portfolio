const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'assets', 'images', 'uploads');

const ADMIN_USER = process.env.ADMIN_USER || 'carladev';
const ADMIN_PASS = process.env.ADMIN_PASS || 'cambia-esto-ya';
const SESSION_SECRET = process.env.SESSION_SECRET || 'cambia-esta-session-secret';

if (!process.env.ADMIN_USER || !process.env.ADMIN_PASS || !process.env.SESSION_SECRET) {
  console.warn('[WARN] Estas usando credenciales o secret por defecto. Configura .env antes de publicar.');
}

if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    name: 'portfolio_admin_session',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: IS_PRODUCTION,
      maxAge: 1000 * 60 * 60 * 8,
    },
  })
);

app.use(express.static(PUBLIC_DIR));
app.use('/admin/static', express.static(ADMIN_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ext || '.dat';
    cb(null, `${Date.now()}-${Math.floor(Math.random() * 1e9)}${safeExt}`);
  },
});
const upload = multer({ storage });

function requireAuth(req, res, next) {
  if (req.session?.isAdmin) {
    return next();
  }
  return res.status(401).json({ success: false, error: 'No autorizado' });
}

async function ensureStorage() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  try {
    await fs.access(PROJECTS_FILE);
  } catch {
    await fs.writeFile(PROJECTS_FILE, '[]', 'utf8');
  }
}

async function readProjects() {
  await ensureStorage();
  const raw = await fs.readFile(PROJECTS_FILE, 'utf8');
  let items = [];
  try {
    items = JSON.parse(raw);
  } catch {
    items = [];
  }
  if (!Array.isArray(items)) return [];
  return items;
}

async function writeProjects(projects) {
  await ensureStorage();
  await fs.writeFile(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf8');
}

function normalizeTags(tagsRaw) {
  if (!tagsRaw) return [];
  if (Array.isArray(tagsRaw)) return tagsRaw.map(t => String(t).trim()).filter(Boolean);
  return String(tagsRaw)
    .split(',')
    .map(t => t.trim())
    .filter(Boolean);
}

function normalizeProjectInput(body, file, prev = null) {
  const title = String(body.title || '').trim();
  const category = String(body.category || '').trim().toLowerCase();
  const allowedCategory = ['web', 'design', 'video'];

  if (!title) {
    return { error: 'El titulo es obligatorio' };
  }

  if (!allowedCategory.includes(category)) {
    return { error: 'Categoria invalida' };
  }

  const imageUrl = file
    ? `/assets/images/uploads/${file.filename}`
    : String(body.imageUrl || prev?.imageUrl || '').trim();

  const project = {
    title,
    category,
    description: String(body.description || '').trim(),
    tags: normalizeTags(body.tags),
    link: String(body.link || '').trim(),
    videoUrl: String(body.videoUrl || '').trim(),
    imageUrl,
    featured: String(body.featured || '').toLowerCase() === 'true',
    order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
  };

  return { project };
}

function sortProjects(projects) {
  return [...projects].sort((a, b) => {
    const featuredDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featuredDiff !== 0) return featuredDiff;

    const orderDiff = Number(a.order || 0) - Number(b.order || 0);
    if (orderDiff !== 0) return orderDiff;

    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}

app.get('/admin/login', (req, res) => {
  if (req.session?.isAdmin) {
    return res.redirect('/admin');
  }
  return res.sendFile(path.join(ADMIN_DIR, 'login.html'));
});

app.post('/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    req.session.user = ADMIN_USER;
    return res.json({ success: true });
  }
  return res.status(401).json({ success: false, message: 'Credenciales invalidas' });
});

app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('portfolio_admin_session');
    res.json({ success: true });
  });
});

app.get('/admin/check-auth', (req, res) => {
  if (!req.session?.isAdmin) {
    return res.json({ authenticated: false });
  }
  return res.json({ authenticated: true, user: req.session.user || ADMIN_USER });
});

app.get('/admin', (req, res) => {
  if (!req.session?.isAdmin) {
    return res.redirect('/admin/login');
  }
  return res.sendFile(path.join(ADMIN_DIR, 'index.html'));
});

app.get('/admin/api/projects', requireAuth, async (_req, res) => {
  try {
    const projects = await readProjects();
    return res.json({ success: true, projects: sortProjects(projects) });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'No se pudo cargar proyectos' });
  }
});

app.post('/admin/api/projects', requireAuth, upload.single('media'), async (req, res) => {
  try {
    const existing = await readProjects();
    const { project, error } = normalizeProjectInput(req.body, req.file);
    if (error) {
      return res.status(400).json({ success: false, error });
    }

    const now = new Date().toISOString();
    const newProject = {
      _id: crypto.randomUUID(),
      ...project,
      createdAt: now,
      updatedAt: now,
    };

    existing.push(newProject);
    await writeProjects(existing);

    return res.json({ success: true, project: newProject });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'No se pudo guardar proyecto' });
  }
});

app.put('/admin/api/projects/:id', requireAuth, upload.single('media'), async (req, res) => {
  try {
    const projects = await readProjects();
    const id = req.params.id;
    const index = projects.findIndex(item => item._id === id);

    if (index < 0) {
      return res.status(404).json({ success: false, error: 'Proyecto no encontrado' });
    }

    const current = projects[index];
    const { project, error } = normalizeProjectInput(req.body, req.file, current);

    if (error) {
      return res.status(400).json({ success: false, error });
    }

    projects[index] = {
      ...current,
      ...project,
      updatedAt: new Date().toISOString(),
    };

    await writeProjects(projects);
    return res.json({ success: true, project: projects[index] });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'No se pudo actualizar proyecto' });
  }
});

app.delete('/admin/api/projects/:id', requireAuth, async (req, res) => {
  try {
    const id = req.params.id;
    const projects = await readProjects();
    const next = projects.filter(item => item._id !== id);

    if (next.length === projects.length) {
      return res.status(404).json({ success: false, error: 'Proyecto no encontrado' });
    }

    await writeProjects(next);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'No se pudo eliminar proyecto' });
  }
});

app.listen(PORT, async () => {
  await ensureStorage();
  console.log(`Servidor activo en http://localhost:${PORT}`);
  console.log('Admin login en http://localhost:' + PORT + '/admin/login');
});
