// ===============================
// News Portal - FULL app.js (AUTO PORT + FIXED LOGIN)
// Tries ports: 3000, 4000, 5000
// ===============================

const PORTS_TO_TRY = [3000, 4000, 5000];
let API = null;

// ---------- PAGE REFS ----------
const pages = {
  login: document.getElementById("page-login"),
  list: document.getElementById("page-list"),
  create: document.getElementById("page-create"),
  detail: document.getElementById("page-detail"),
  edit: document.getElementById("page-edit"),
};

const whoami = document.getElementById("whoami");
const logoutBtn = document.getElementById("logoutBtn");

// Login elements
const userSelect = document.getElementById("userSelect");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");

// List elements
const newsList = document.getElementById("newsList");
const goCreateBtn = document.getElementById("goCreateBtn");

// Create elements
const createForm = document.getElementById("createForm");
const createTitle = document.getElementById("createTitle");
const createBody = document.getElementById("createBody");
const createError = document.getElementById("createError");

// Detail elements
const detailTitle = document.getElementById("detailTitle");
const detailAuthor = document.getElementById("detailAuthor");
const detailBody = document.getElementById("detailBody");
const commentsList = document.getElementById("commentsList");

// Comment
const commentForm = document.getElementById("commentForm");
const commentText = document.getElementById("commentText");
const commentError = document.getElementById("commentError");

// Edit
const editForm = document.getElementById("editForm");
const editTitle = document.getElementById("editTitle");
const editBody = document.getElementById("editBody");
const editError = document.getElementById("editError");

// ---------- STORAGE ----------
function getUser() {
  const raw = localStorage.getItem("loggedInUser");
  return raw ? JSON.parse(raw) : null;
}
function setUser(user) {
  localStorage.setItem("loggedInUser", JSON.stringify(user));
}
function clearUser() {
  localStorage.removeItem("loggedInUser");
}

// ---------- UI ----------
function showPage(name) {
  Object.values(pages).forEach(p => p.classList.remove("active"));
  pages[name].classList.add("active");

  const u = getUser();
  whoami.textContent = u ? `Logged in as: ${u.name}` : "";
  logoutBtn.style.display = u ? "inline-block" : "none";
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------- AUTO DETECT API ----------
async function detectAPI() {
  for (const p of PORTS_TO_TRY) {
    try {
      const res = await fetch(`http://localhost:${p}/users`);
      if (res.ok) {
        API = `http://localhost:${p}`;
        console.log("✅ Backend found at:", API);
        return;
      }
    } catch (_) {}
  }
  throw new Error("Backend not found on ports 3000/4000/5000");
}

// ---------- API HELPERS ----------
async function apiGet(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${path} failed (${res.status})`);
  return res.json();
}
async function apiPatch(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${path} failed (${res.status})`);
  return res.json();
}
async function apiDelete(path) {
  const res = await fetch(`${API}${path}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`DELETE ${path} failed (${res.status})`);
  return true;
}

// ===============================
// LOGIN
// ===============================
async function renderLogin() {
  showPage("login");
  if (loginError) loginError.textContent = "";

  try {
    const users = await apiGet("/users");

    userSelect.innerHTML = users
      .map(u => `<option value="${u.id}">${u.name}</option>`)
      .join("");

    if (users.length > 0) userSelect.value = String(users[0].id);
  } catch (e) {
    console.error(e);
    if (loginError) loginError.textContent = "❌ Backend not running / wrong port";
  }
}

loginBtn.addEventListener("click", async (e) => {
  e.preventDefault();

  console.log("Login clicked ✅");

  const id = userSelect.value;
  if (!id) {
    if (loginError) loginError.textContent = "Select a user first.";
    return;
  }

  try {
    const user = await apiGet(`/users/${id}`);
    setUser(user);

    window.location.hash = "#/news";
    await router();
  } catch (err) {
    console.error(err);
    alert("Backend error. Start json-server and make sure /users works in browser.");
  }
});

// ===============================
// LIST
// ===============================
goCreateBtn.addEventListener("click", () => {
  window.location.hash = "#/create";
});

async function renderList() {
  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  showPage("list");

  const [users, news] = await Promise.all([apiGet("/users"), apiGet("/news")]);
  const userMap = new Map(users.map(x => [String(x.id), x.name]));

  if (!news.length) {
    newsList.innerHTML = `<div class="item">No news yet. Create one!</div>`;
    return;
  }

  newsList.innerHTML = news
    .slice()
    .reverse()
    .map(item => {
      const authorName = userMap.get(String(item.author_id)) || "Unknown";
      const isAuthor = String(u.id) === String(item.author_id);

      return `
        <div class="item">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="muted">Author: ${escapeHtml(authorName)}</div>
          <div class="actions">
            <button class="btn btn-light" data-link="#/news/${item.id}">View</button>
            ${
              isAuthor
                ? `<button class="btn" data-link="#/edit/${item.id}">Edit</button>
                   <button class="btn btn-danger" data-del="${item.id}">Delete</button>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");

  document.querySelectorAll("[data-link]").forEach(btn => {
    btn.onclick = () => (window.location.hash = btn.getAttribute("data-link"));
  });

  document.querySelectorAll("[data-del]").forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute("data-del");
      if (!confirm("Delete this news?")) return;
      await apiDelete(`/news/${id}`);
      await renderList();
    };
  });
}

// ===============================
// CREATE
// ===============================
function renderCreate() {
  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  showPage("create");
  createError.textContent = "";
}

createForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  createError.textContent = "";

  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  const title = createTitle.value.trim();
  const body = createBody.value.trim();

  if (!title) return (createError.textContent = "Title is required.");
  if (body.length < 20) return (createError.textContent = "Body must be at least 20 characters.");

  await apiPost("/news", { title, body, author_id: u.id, comments: [] });

  createTitle.value = "";
  createBody.value = "";
  window.location.hash = "#/news";
});

// ===============================
// DETAIL + COMMENTS
// ===============================
let currentDetailId = null;

async function renderDetail(id) {
  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  currentDetailId = id;
  showPage("detail");

  const [users, item] = await Promise.all([apiGet("/users"), apiGet(`/news/${id}`)]);
  const userMap = new Map(users.map(x => [String(x.id), x.name]));

  detailTitle.textContent = item.title;
  detailAuthor.textContent = `Author: ${userMap.get(String(item.author_id)) || "Unknown"}`;
  detailBody.textContent = item.body;

  const comments = item.comments || [];
  commentsList.innerHTML = comments.length
    ? comments.map(c => `
        <div class="item">
          <div class="muted">${escapeHtml(userMap.get(String(c.user_id)) || "Unknown")} says:</div>
          <div>${escapeHtml(c.text)}</div>
        </div>
      `).join("")
    : `<div class="item">No comments yet.</div>`;

  commentError.textContent = "";
}

commentForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  commentError.textContent = "";

  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  const text = commentText.value.trim();
  if (!text) return (commentError.textContent = "Comment cannot be empty.");

  const item = await apiGet(`/news/${currentDetailId}`);
  const updated = [...(item.comments || []), { user_id: u.id, text }];

  await apiPatch(`/news/${currentDetailId}`, { comments: updated });

  commentText.value = "";
  await renderDetail(currentDetailId);
});

// ===============================
// EDIT
// ===============================
let currentEditId = null;

async function renderEdit(id) {
  const u = getUser();
  if (!u) return (window.location.hash = "#/login");

  const item = await apiGet(`/news/${id}`);
  if (String(item.author_id) !== String(u.id)) {
    alert("Only the author can edit this news.");
    window.location.hash = "#/news";
    return;
  }

  currentEditId = id;
  showPage("edit");
  editTitle.value = item.title;
  editBody.value = item.body;
  editError.textContent = "";
}

editForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  editError.textContent = "";

  const title = editTitle.value.trim();
  const body = editBody.value.trim();

  if (!title) return (editError.textContent = "Title is required.");
  if (body.length < 20) return (editError.textContent = "Body must be at least 20 characters.");

  await apiPatch(`/news/${currentEditId}`, { title, body });
  window.location.hash = "#/news";
});

// ===============================
// ROUTER
// ===============================
async function router() {
  const hash = window.location.hash || "#/login";
  const parts = hash.replace("#/", "").split("/");

  const route = parts[0];
  const id = parts[1];

  if (route === "login") return renderLogin();
  if (route === "news" && !id) return renderList();
  if (route === "news" && id) return renderDetail(id);
  if (route === "create") return renderCreate();
  if (route === "edit" && id) return renderEdit(id);

  window.location.hash = "#/login";
}

// ===============================
// LOGOUT + INIT
// ===============================
logoutBtn.addEventListener("click", () => {
  clearUser();
  window.location.hash = "#/login";
});

window.addEventListener("hashchange", router);

(async () => {
  try {
    await detectAPI();
    await router();
  } catch (e) {
    console.error(e);
    showPage("login");
    if (loginError) {
      loginError.textContent =
        "❌ Backend not found. Start json-server on port 3000, 4000, or 5000.";
    }
  }
})();
