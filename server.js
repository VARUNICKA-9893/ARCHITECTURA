const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { db, hashPassword, verifyPassword } = require("./db");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const UPLOADS_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const COOKIE_NAME = "architectura_sid";

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.title, u.studio, u.bio, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    title: row.title,
    studio: row.studio,
    bio: row.bio,
    created_at: row.created_at,
    token,
  };
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expires);
  return {
    cookie: `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`,
  };
}

function getUserState(userId) {
  const enrolled = db.prepare("SELECT module_id FROM enrollments WHERE user_id = ?").all(userId).map((r) => r.module_id);
  const completed = db.prepare("SELECT lesson_id FROM lesson_progress WHERE user_id = ?").all(userId).map((r) => r.lesson_id);
  const favorites = db.prepare("SELECT item_type, item_id FROM favorites WHERE user_id = ?").all(userId);
  const quizAttempts = db
    .prepare("SELECT id, category, score, total, created_at FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20")
    .all(userId);

  const badges = [];
  if (completed.length >= 1) badges.push({ title: "First Threshold", desc: "Completed your first Academy lesson" });
  if (completed.length >= 6) badges.push({ title: "Spatial Thinker", desc: "Completed 6+ architectural lessons" });
  if (quizAttempts.some((a) => a.score === a.total && a.total > 0)) badges.push({ title: "Master Eye", desc: "Scored 100% on an architecture challenge" });
  if (favorites.length >= 3) badges.push({ title: "Curator", desc: "Saved 3+ landmarks or projects" });

  return { enrolled, completed, favorites, quizAttempts, badges };
}

function getShowcaseProjects(currentUserId) {
  const rows = db
    .prepare(
      `SELECT p.*, u.name AS author_name, u.title AS author_title, u.studio AS author_studio,
        (SELECT COUNT(*) FROM showcase_likes l WHERE l.project_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM showcase_comments c WHERE c.project_id = p.id) AS comment_count
       FROM showcase_projects p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC, p.id DESC`
    )
    .all();

  const likedIds = currentUserId
    ? new Set(db.prepare("SELECT project_id FROM showcase_likes WHERE user_id = ?").all(currentUserId).map((r) => r.project_id))
    : new Set();

  return rows.map((r) => ({
    ...r,
    liked: likedIds.has(r.id),
  }));
}

function buildBootstrap(user) {
  const styles = db.prepare("SELECT * FROM styles").all().map((s) => ({
    ...s,
    characteristics: JSON.parse(s.characteristics_json),
    architects: JSON.parse(s.architects_json),
    examples: JSON.parse(s.examples_json),
  }));

  const modulesRaw = db.prepare("SELECT * FROM modules ORDER BY code ASC").all();
  const lessonsRaw = db.prepare("SELECT * FROM lessons ORDER BY module_id ASC, order_index ASC").all();
  const lessonsByMod = {};
  for (const l of lessonsRaw) {
    if (!lessonsByMod[l.module_id]) lessonsByMod[l.module_id] = [];
    lessonsByMod[l.module_id].push({
      ...l,
      key_points: JSON.parse(l.key_points_json),
    });
  }
  const modules = modulesRaw.map((m) => ({
    ...m,
    objectives: JSON.parse(m.objectives_json),
    lessons: lessonsByMod[m.id] || [],
  }));

  const masterpieces = db.prepare("SELECT * FROM masterpieces").all().map((m) => ({
    ...m,
    materials: JSON.parse(m.materials_json),
    facts: JSON.parse(m.facts_json),
  }));

  const materials = db.prepare("SELECT * FROM materials").all().map((m) => ({
    ...m,
    properties: JSON.parse(m.properties_json),
    applications: JSON.parse(m.applications_json),
    pros: JSON.parse(m.pros_json),
    cons: JSON.parse(m.cons_json),
    examples: JSON.parse(m.examples_json),
  }));

  const journal = db.prepare("SELECT * FROM journal ORDER BY published_date DESC, id DESC").all();

  const quizQuestions = db
    .prepare("SELECT id, category, prompt, options_json FROM quiz_questions")
    .all()
    .map((q) => ({
      id: q.id,
      category: q.category,
      prompt: q.prompt,
      options: JSON.parse(q.options_json),
    }));

  const showcase = getShowcaseProjects(user ? user.id : null);

  return {
    styles,
    modules,
    masterpieces,
    materials,
    journal,
    quizQuestions,
    showcase,
    user: user ? { id: user.id, name: user.name, email: user.email, role: user.role, title: user.title, studio: user.studio, bio: user.bio } : null,
    userState: user ? getUserState(user.id) : { enrolled: [], completed: [], favorites: [], quizAttempts: [], badges: [] },
  };
}

function saveBase64Image(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return "";
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return "";
  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const buf = Buffer.from(match[2], "base64");
  if (buf.length > 4 * 1024 * 1024) return "";
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  return `/uploads/${filename}`;
}

async function handleApi(req, res, urlObj) {
  const { pathname, searchParams } = urlObj;
  const method = req.method;
  const user = getSessionUser(req);

  if (method === "GET" && pathname === "/api/health") {
    return sendJson(res, 200, { status: "ok", app: "ARCHITECTURA" });
  }

  if (method === "GET" && pathname === "/api/bootstrap") {
    return sendJson(res, 200, buildBootstrap(user));
  }

  if (method === "GET" && pathname === "/api/search") {
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    if (!q) return sendJson(res, 200, { query: "", results: [] });
    const like = `%${q}%`;
    const styles = db.prepare("SELECT id, name AS title, era AS subtitle, 'style' AS kind FROM styles WHERE lower(name) LIKE ? OR lower(summary) LIKE ? LIMIT 6").all(like, like);
    const buildings = db.prepare("SELECT id, name AS title, location AS subtitle, 'masterpiece' AS kind FROM masterpieces WHERE lower(name) LIKE ? OR lower(architect) LIKE ? OR lower(location) LIKE ? LIMIT 6").all(like, like, like);
    const lessons = db.prepare("SELECT id, module_id, title, duration AS subtitle, 'lesson' AS kind FROM lessons WHERE lower(title) LIKE ? OR lower(overview) LIKE ? LIMIT 6").all(like, like);
    const materials = db.prepare("SELECT id, name AS title, category AS subtitle, 'material' AS kind FROM materials WHERE lower(name) LIKE ? OR lower(summary) LIKE ? LIMIT 5").all(like, like);
    const journal = db.prepare("SELECT id, title, category AS subtitle, 'journal' AS kind FROM journal WHERE lower(title) LIKE ? OR lower(excerpt) LIKE ? LIMIT 5").all(like, like);
    return sendJson(res, 200, { query: q, results: [...styles, ...buildings, ...lessons, ...materials, ...journal] });
  }

  // AUTH
  if (method === "POST" && pathname === "/api/auth/register") {
    const body = await readJsonBody(req);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const title = String(body.title || "Architecture Student").trim();
    if (name.length < 2 || !email.includes("@") || password.length < 6) {
      return sendJson(res, 400, { error: "Please provide a valid name, email, and password (min 6 characters)." });
    }
    const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (exists) {
      return sendJson(res, 409, { error: "An account with this email already exists." });
    }
    const info = db
      .prepare("INSERT INTO users (name, email, password_hash, role, title) VALUES (?, ?, ?, 'member', ?)")
      .run(name, email, hashPassword(password), title);
    const userId = Number(info.lastInsertRowid);
    const { cookie } = createSession(userId);
    const newUser = { id: userId, name, email, role: "member", title, studio: "", bio: "" };
    return sendJson(res, 201, { user: newUser, userState: getUserState(userId) }, { "Set-Cookie": cookie });
  }

  if (method === "POST" && pathname === "/api/auth/login") {
    const body = await readJsonBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      return sendJson(res, 401, { error: "Invalid email or password." });
    }
    const { cookie } = createSession(row.id);
    const cleanUser = { id: row.id, name: row.name, email: row.email, role: row.role, title: row.title, studio: row.studio, bio: row.bio };
    return sendJson(res, 200, { user: cleanUser, userState: getUserState(row.id) }, { "Set-Cookie": cookie });
  }

  if (method === "POST" && pathname === "/api/auth/logout") {
    if (user && user.token) {
      db.prepare("DELETE FROM sessions WHERE token = ?").run(user.token);
    }
    return sendJson(res, 200, { ok: true }, { "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0` });
  }

  if (method === "GET" && pathname === "/api/auth/me") {
    if (!user) return sendJson(res, 200, { user: null, userState: null });
    return sendJson(res, 200, {
      user: { id: user.id, name: user.name, email: user.email, role: user.role, title: user.title, studio: user.studio, bio: user.bio },
      userState: getUserState(user.id),
    });
  }

  if (method === "PATCH" && pathname === "/api/auth/profile") {
    if (!user) return sendJson(res, 401, { error: "Please sign in first." });
    const body = await readJsonBody(req);
    const name = String(body.name || user.name).trim();
    const title = String(body.title || "").trim();
    const studio = String(body.studio || "").trim();
    const bio = String(body.bio || "").trim();
    if (name.length < 2) return sendJson(res, 400, { error: "Name must be at least 2 characters." });
    db.prepare("UPDATE users SET name = ?, title = ?, studio = ?, bio = ? WHERE id = ?").run(name, title, studio, bio, user.id);
    return sendJson(res, 200, {
      user: { id: user.id, name, email: user.email, role: user.role, title, studio, bio },
    });
  }

  // ACADEMY
  if (method === "POST" && pathname === "/api/academy/enroll") {
    if (!user) return sendJson(res, 401, { error: "Sign in to enroll in Academy modules." });
    const body = await readJsonBody(req);
    const moduleId = String(body.module_id || "");
    const mod = db.prepare("SELECT id FROM modules WHERE id = ?").get(moduleId);
    if (!mod) return sendJson(res, 404, { error: "Module not found." });
    db.prepare("INSERT OR IGNORE INTO enrollments (user_id, module_id) VALUES (?, ?)").run(user.id, moduleId);
    return sendJson(res, 200, { userState: getUserState(user.id) });
  }

  if (method === "POST" && pathname === "/api/academy/complete") {
    if (!user) return sendJson(res, 401, { error: "Sign in to track lesson progress." });
    const body = await readJsonBody(req);
    const lessonId = String(body.lesson_id || "");
    const lesson = db.prepare("SELECT id, module_id FROM lessons WHERE id = ?").get(lessonId);
    if (!lesson) return sendJson(res, 404, { error: "Lesson not found." });
    const existing = db.prepare("SELECT 1 FROM lesson_progress WHERE user_id = ? AND lesson_id = ?").get(user.id, lessonId);
    if (existing) {
      db.prepare("DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?").run(user.id, lessonId);
    } else {
      db.prepare("INSERT OR IGNORE INTO enrollments (user_id, module_id) VALUES (?, ?)").run(user.id, lesson.module_id);
      db.prepare("INSERT INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)").run(user.id, lessonId);
    }
    return sendJson(res, 200, { userState: getUserState(user.id), completed: !existing });
  }

  // FAVORITES
  if (method === "POST" && pathname === "/api/favorites/toggle") {
    if (!user) return sendJson(res, 401, { error: "Sign in to save projects and landmarks." });
    const body = await readJsonBody(req);
    const itemType = String(body.item_type || "");
    const itemId = String(body.item_id || "");
    if (!["masterpiece", "style", "showcase"].includes(itemType) || !itemId) {
      return sendJson(res, 400, { error: "Invalid favorite item." });
    }
    const existing = db
      .prepare("SELECT 1 FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?")
      .get(user.id, itemType, itemId);
    if (existing) {
      db.prepare("DELETE FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?").run(user.id, itemType, itemId);
    } else {
      db.prepare("INSERT INTO favorites (user_id, item_type, item_id) VALUES (?, ?, ?)").run(user.id, itemType, itemId);
    }
    return sendJson(res, 200, { saved: !existing, userState: getUserState(user.id) });
  }

  // SHOWCASE
  if (method === "GET" && pathname === "/api/showcase") {
    return sendJson(res, 200, { projects: getShowcaseProjects(user ? user.id : null) });
  }

  if (method === "POST" && pathname === "/api/showcase") {
    if (!user) return sendJson(res, 401, { error: "Sign in to upload a project." });
    const body = await readJsonBody(req);
    const title = String(body.title || "").trim();
    const category = String(body.category || "Concept").trim();
    const location = String(body.location || "Global").trim();
    const year = String(body.year || "2026").trim();
    const concept = String(body.concept || "").trim();
    const materials = String(body.materials || "").trim();
    if (title.length < 3 || concept.length < 15) {
      return sendJson(res, 400, { error: "Please provide a project title and concept description (min 15 chars)." });
    }
    const imageUrl = saveBase64Image(body.image_data_url);
    const info = db
      .prepare("INSERT INTO showcase_projects (user_id, title, category, location, year, concept, materials, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(user.id, title, category, location, year, concept, materials, imageUrl);
    return sendJson(res, 201, { id: Number(info.lastInsertRowid), projects: getShowcaseProjects(user.id) });
  }

  const likeMatch = pathname.match(/^\/api\/showcase\/(\d+)\/like$/);
  if (method === "POST" && likeMatch) {
    if (!user) return sendJson(res, 401, { error: "Sign in to like community projects." });
    const projectId = Number(likeMatch[1]);
    const existing = db.prepare("SELECT 1 FROM showcase_likes WHERE user_id = ? AND project_id = ?").get(user.id, projectId);
    if (existing) {
      db.prepare("DELETE FROM showcase_likes WHERE user_id = ? AND project_id = ?").run(user.id, projectId);
    } else {
      db.prepare("INSERT INTO showcase_likes (user_id, project_id) VALUES (?, ?)").run(user.id, projectId);
    }
    return sendJson(res, 200, { projects: getShowcaseProjects(user.id) });
  }

  const commentsMatch = pathname.match(/^\/api\/showcase\/(\d+)\/comments$/);
  if (commentsMatch) {
    const projectId = Number(commentsMatch[1]);
    if (method === "GET") {
      const comments = db
        .prepare(
          `SELECT c.id, c.body, c.created_at, u.name AS author_name, u.title AS author_title
           FROM showcase_comments c
           JOIN users u ON u.id = c.user_id
           WHERE c.project_id = ?
           ORDER BY c.created_at ASC`
        )
        .all(projectId);
      return sendJson(res, 200, { comments });
    }
    if (method === "POST") {
      if (!user) return sendJson(res, 401, { error: "Sign in to post a comment." });
      const body = await readJsonBody(req);
      const text = String(body.body || "").trim();
      if (text.length < 2) return sendJson(res, 400, { error: "Comment cannot be empty." });
      db.prepare("INSERT INTO showcase_comments (project_id, user_id, body) VALUES (?, ?, ?)").run(projectId, user.id, text);
      const comments = db
        .prepare(
          `SELECT c.id, c.body, c.created_at, u.name AS author_name, u.title AS author_title
           FROM showcase_comments c
           JOIN users u ON u.id = c.user_id
           WHERE c.project_id = ?
           ORDER BY c.created_at ASC`
        )
        .all(projectId);
      return sendJson(res, 201, { comments, projects: getShowcaseProjects(user.id) });
    }
  }

  const delProjMatch = pathname.match(/^\/api\/showcase\/(\d+)$/);
  if (method === "DELETE" && delProjMatch) {
    if (!user) return sendJson(res, 401, { error: "Authentication required." });
    const projectId = Number(delProjMatch[1]);
    const proj = db.prepare("SELECT user_id FROM showcase_projects WHERE id = ?").get(projectId);
    if (!proj) return sendJson(res, 404, { error: "Project not found." });
    if (proj.user_id !== user.id && user.role !== "admin") {
      return sendJson(res, 403, { error: "You can only delete your own projects." });
    }
    db.prepare("DELETE FROM showcase_projects WHERE id = ?").run(projectId);
    return sendJson(res, 200, { projects: getShowcaseProjects(user.id) });
  }

  // QUIZZES
  if (method === "POST" && pathname === "/api/quizzes/submit") {
    const body = await readJsonBody(req);
    const answers = body.answers || {};
    const category = String(body.category || "Mixed Challenge");
    const questions = db.prepare("SELECT * FROM quiz_questions").all();
    const relevant = category === "All" || category === "Mixed Challenge" ? questions : questions.filter((q) => q.category === category);
    let score = 0;
    const review = relevant.map((q) => {
      const picked = Number.isInteger(answers[q.id]) ? answers[q.id] : -1;
      const correct = picked === q.correct_index;
      if (correct) score += 1;
      return {
        id: q.id,
        picked,
        correct_index: q.correct_index,
        correct,
        explanation: q.explanation,
      };
    });
    if (user && relevant.length > 0) {
      db.prepare("INSERT INTO quiz_attempts (user_id, category, score, total) VALUES (?, ?, ?, ?)").run(
        user.id,
        category,
        score,
        relevant.length
      );
    }
    return sendJson(res, 200, {
      score,
      total: relevant.length,
      review,
      userState: user ? getUserState(user.id) : null,
    });
  }

  // NEWSLETTER & CONTACT
  if (method === "POST" && pathname === "/api/newsletter") {
    const body = await readJsonBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    if (!email.includes("@")) return sendJson(res, 400, { error: "Please enter a valid email address." });
    const exists = db.prepare("SELECT id FROM newsletter_subscribers WHERE email = ?").get(email);
    if (exists) {
      return sendJson(res, 200, { message: "You are already subscribed to the ARCHITECTURA Dispatch." });
    }
    db.prepare("INSERT INTO newsletter_subscribers (email, name) VALUES (?, ?)").run(email, name);
    return sendJson(res, 201, { message: "Subscribed! Welcome to the ARCHITECTURA Dispatch." });
  }

  if (method === "POST" && pathname === "/api/contact") {
    const body = await readJsonBody(req);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const topic = String(body.topic || "General Inquiry").trim();
    const message = String(body.message || "").trim();
    if (name.length < 2 || !email.includes("@") || message.length < 10) {
      return sendJson(res, 400, { error: "Please complete your name, valid email, and a short message." });
    }
    db.prepare("INSERT INTO contact_messages (name, email, topic, message) VALUES (?, ?, ?, ?)").run(name, email, topic, message);
    return sendJson(res, 201, { message: "Message received by the ARCHITECTURA editorial desk." });
  }

  // ADMIN CMS
  if (pathname.startsWith("/api/admin/")) {
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Admin privileges required." });
    }

    if (method === "GET" && pathname === "/api/admin/overview") {
      const stats = {
        users: db.prepare("SELECT COUNT(*) AS c FROM users").get().c,
        showcase: db.prepare("SELECT COUNT(*) AS c FROM showcase_projects").get().c,
        comments: db.prepare("SELECT COUNT(*) AS c FROM showcase_comments").get().c,
        journal: db.prepare("SELECT COUNT(*) AS c FROM journal").get().c,
        subscribers: db.prepare("SELECT COUNT(*) AS c FROM newsletter_subscribers").get().c,
        messages: db.prepare("SELECT COUNT(*) AS c FROM contact_messages").get().c,
        quizAttempts: db.prepare("SELECT COUNT(*) AS c FROM quiz_attempts").get().c,
      };
      const messages = db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 25").all();
      const subscribers = db.prepare("SELECT * FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 25").all();
      return sendJson(res, 200, { stats, messages, subscribers });
    }

    if (method === "POST" && pathname === "/api/admin/journal") {
      const body = await readJsonBody(req);
      const title = String(body.title || "").trim();
      const category = String(body.category || "Editorial").trim();
      const excerpt = String(body.excerpt || "").trim();
      const content = String(body.body || "").trim();
      const visualKey = String(body.visual_key || "contemporary");
      if (title.length < 4 || excerpt.length < 10 || content.length < 20) {
        return sendJson(res, 400, { error: "Please complete title, excerpt, and article body." });
      }
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
      const today = new Date().toISOString().slice(0, 10);
      db.prepare(
        "INSERT INTO journal (slug, title, category, author, read_time, published_date, excerpt, body, visual_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run(slug, title, category, user.name, "5 min read", today, excerpt, content, visualKey);
      return sendJson(res, 201, { journal: db.prepare("SELECT * FROM journal ORDER BY published_date DESC, id DESC").all() });
    }

    const delJournal = pathname.match(/^\/api\/admin\/journal\/(\d+)$/);
    if (method === "DELETE" && delJournal) {
      db.prepare("DELETE FROM journal WHERE id = ?").run(Number(delJournal[1]));
      return sendJson(res, 200, { journal: db.prepare("SELECT * FROM journal ORDER BY published_date DESC, id DESC").all() });
    }
  }

  return sendJson(res, 404, { error: `API endpoint not found: ${method} ${pathname}` });
}

function serveStatic(req, res, pathname) {
  let filePath;
  if (pathname.startsWith("/uploads/")) {
    const safeName = path.basename(pathname);
    filePath = path.join(UPLOADS_DIR, safeName);
  } else {
    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    filePath = path.normalize(path.join(PUBLIC_DIR, rel));
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // Fallback to SPA index
    filePath = path.join(PUBLIC_DIR, "index.html");
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (urlObj.pathname.startsWith("/api/")) {
      await handleApi(req, res, urlObj);
    } else {
      serveStatic(req, res, urlObj.pathname);
    }
  } catch (err) {
    console.error("Server error:", err);
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`ARCHITECTURA server running at http://localhost:${PORT}`);
});
