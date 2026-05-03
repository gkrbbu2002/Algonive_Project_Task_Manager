/* ===== TASK MANAGER - app.js ===== */
'use strict';

// ── STATE ──────────────────────────────────────────────────────────────────
let tasks = [];
let editingId = null;
let deletingId = null;
let currentFilter = 'all';
let formCollapsed = false;

const STORAGE_KEY = 'algonive_tasks_v2';

// ── INIT ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  if (tasks.length === 0) loadSampleData();
  setupForm();
  setupEditForm();
  buildStarField();
  startLightningLoop();
  startClock();
  filterAndRender();
  setInterval(checkReminders, 60000);
  checkReminders();
  setMinDate('task-due');
  // Set footer year
  const fy = document.getElementById('footer-year');
  if (fy) fy.textContent = '© ' + new Date().getFullYear();
});

function setMinDate(id) {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.getElementById(id).min = now.toISOString().slice(0, 16);
}

// ── LOCAL STORAGE ──────────────────────────────────────────────────────────
function loadTasks() {
  try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { tasks = []; }
}
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ── SAMPLE DATA ────────────────────────────────────────────────────────────
function dueDate(daysOffset, hour) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, 0, 0, 0);
  // format as datetime-local string
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}
function loadSampleData() {
  const ago = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };
  tasks = [
    { id:'s1', title:'Design Space Dashboard UI',       desc:'Create modern glassmorphism UI with dark theme, animated components and responsive layout.',    due:dueDate(1,10),  priority:'high',   tags:['design','ui','urgent'],         completed:false, createdAt:ago(3),  reminded:false },
    { id:'s2', title:'Review Codebase Architecture',    desc:'Go through the entire codebase, identify bottlenecks and refactor legacy modules for performance.', due:dueDate(3,14), priority:'medium', tags:['code','review'],               completed:false, createdAt:ago(2),  reminded:false },
    { id:'s3', title:'Write Unit Tests',                desc:'Cover all service-layer functions with proper unit and integration tests. Target 90% coverage.',  due:dueDate(0,17),  priority:'medium', tags:['testing','quality'],            completed:false, createdAt:ago(1),  reminded:false },
    { id:'s4', title:'Deploy to Production',            desc:'Push latest release to the production server, monitor logs and verify all health-checks pass.',  due:dueDate(7, 9),  priority:'high',   tags:['devops','release'],            completed:false, createdAt:ago(4),  reminded:false },
    { id:'s5', title:'Update API Documentation',        desc:'Rewrite the API docs, add new endpoint descriptions and update the Postman collection.',          due:dueDate(5,11),  priority:'low',    tags:['docs','api'],                  completed:true,  createdAt:ago(7),  reminded:false },
    { id:'s6', title:'Fix Authentication Bug',          desc:'Users report intermittent 401 errors on login. Investigate token refresh logic and patch it.',    due:dueDate(-1,12), priority:'high',   tags:['bug','auth','critical'],        completed:false, createdAt:ago(2),  reminded:false },
    { id:'s7', title:'Optimize Database Queries',       desc:'Profile slow queries on the dashboard endpoint. Add proper indexes and batch slow N+1 calls.',    due:dueDate(-2,16), priority:'medium', tags:['database','performance'],       completed:false, createdAt:ago(5),  reminded:false },
    { id:'s8', title:'Team Sprint Planning Meeting',    desc:'Organize next sprint goals, assign tickets to team members, and set delivery milestones.',        due:dueDate(0,15),  priority:'medium', tags:['meeting','planning'],          completed:false, createdAt:ago(1),  reminded:false },
    { id:'s9', title:'Security Penetration Test',       desc:'Run full security audit, identify XSS and SQL injection vectors, patch all vulnerabilities found.', due:dueDate(6,10), priority:'high',   tags:['security','audit'],            completed:false, createdAt:ago(3),  reminded:false },
    { id:'s10',title:'Setup CI/CD Pipeline',            desc:'Configure GitHub Actions for automated build, test and deploy workflows on every PR merge.',       due:dueDate(4,13),  priority:'low',    tags:['devops','automation'],         completed:true,  createdAt:ago(6),  reminded:false },
    { id:'s11',title:'Client Presentation Prep',        desc:'Prepare slides and demo for the Q2 client presentation showcasing all new product features.',      due:dueDate(2,11),  priority:'high',   tags:['presentation','client'],       completed:true,  createdAt:ago(4),  reminded:false },
    { id:'s12',title:'Mobile Responsive Fixes',         desc:'Fix layout breakpoints on tablets and phones. Test on iOS Safari and Android Chrome browsers.',    due:dueDate(-3,14), priority:'medium', tags:['mobile','css','bug'],          completed:false, createdAt:ago(3),  reminded:false },
  ];
  saveTasks();
}

// ── FORM SETUP ─────────────────────────────────────────────────────────────
function setupForm() {
  const form = document.getElementById('task-form');
  const titleEl = document.getElementById('task-title');
  const descEl  = document.getElementById('task-desc');

  titleEl.addEventListener('input', () => {
    document.getElementById('title-count').textContent = `${titleEl.value.length} / 120`;
  });
  descEl.addEventListener('input', () => {
    document.getElementById('desc-count').textContent = `${descEl.value.length} / 600`;
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const title = titleEl.value.trim();
    const desc  = descEl.value.trim();
    const due   = document.getElementById('task-due').value;
    const priority = document.getElementById('task-priority').value;
    const tags  = parseTags(document.getElementById('task-tags').value);

    if (!title || !due) { showToast('Please fill in required fields.', 'error'); return; }

    const task = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      title, desc, due, priority, tags,
      completed: false,
      createdAt: new Date().toISOString(),
      reminded: false
    };

    tasks.unshift(task);
    saveTasks();
    filterAndRender();
    updateStats();
    clearForm();
    showToast(`Task "${title}" launched! 🚀`, 'success');
    animateStatBump();
  });
}

function clearForm() {
  document.getElementById('task-form').reset();
  document.getElementById('title-count').textContent = '0 / 120';
  document.getElementById('desc-count').textContent = '0 / 600';
  setMinDate('task-due');
}

function parseTags(str) {
  return str.split(',').map(t => t.trim()).filter(Boolean);
}

// ── TOGGLE FORM ────────────────────────────────────────────────────────────
function toggleForm() {
  formCollapsed = !formCollapsed;
  const form  = document.getElementById('task-form');
  const btn   = document.getElementById('form-toggle');
  form.style.display = formCollapsed ? 'none' : '';
  btn.textContent = formCollapsed ? '▼' : '▲';
  btn.classList.toggle('collapsed', formCollapsed);
}

// ── FILTER & SORT ──────────────────────────────────────────────────────────
function setFilter(filter, el) {
  currentFilter = filter;
  document.querySelectorAll('.ftab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  filterAndRender();
}

function getFilteredSortedTasks() {
  const search = (document.getElementById('search-input').value || '').toLowerCase();
  const sort   = document.getElementById('sort-select').value;
  const now    = new Date();

  let filtered = tasks.filter(t => {
    const dueDate = new Date(t.due);
    const isToday = isSameDay(dueDate, now);
    const isOverdue = !t.completed && dueDate < now;
    const isUpcoming = !t.completed && dueDate > now && (dueDate - now) <= 7 * 86400000;

    if (currentFilter === 'pending'   && t.completed) return false;
    if (currentFilter === 'completed' && !t.completed) return false;
    if (currentFilter === 'today'     && !isToday) return false;
    if (currentFilter === 'overdue'   && !isOverdue) return false;
    if (currentFilter === 'upcoming'  && !(isUpcoming && !isToday)) return false;

    if (search) {
      const hay = [t.title, t.desc, ...t.tags].join(' ').toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const priMap = { high: 0, medium: 1, low: 2 };
  filtered.sort((a, b) => {
    switch(sort) {
      case 'created-asc':  return new Date(a.createdAt) - new Date(b.createdAt);
      case 'due-asc':      return new Date(a.due) - new Date(b.due);
      case 'due-desc':     return new Date(b.due) - new Date(a.due);
      case 'priority':     return priMap[a.priority] - priMap[b.priority];
      default:             return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });
  return filtered;
}

// ── RENDER ─────────────────────────────────────────────────────────────────
function filterAndRender() {
  const list    = document.getElementById('task-list');
  const empty   = document.getElementById('empty-state');
  const filtered = getFilteredSortedTasks();

  list.innerHTML = '';

  if (filtered.length === 0) {
    empty.classList.remove('hidden');
  } else {
    empty.classList.add('hidden');
    filtered.forEach(t => list.appendChild(createTaskCard(t)));
  }
  updateStats();
  renderProgressBar(filtered);
}

function createTaskCard(task) {
  const now    = new Date();
  const due    = new Date(task.due);
  const isOver = !task.completed && due < now;
  const isSoon = !task.completed && !isOver && (due - now) <= 24 * 3600000;
  const isToday = isSameDay(due, now);

  const card = document.createElement('div');
  card.className = `task-card priority-${task.priority}${task.completed ? ' completed' : ''}${isOver ? ' overdue' : ''}`;
  card.dataset.id = task.id;

  // Badges
  let badges = `<span class="badge badge-${task.priority}">${task.priority.toUpperCase()}</span>`;
  if (task.completed) badges += `<span class="badge badge-done">✓ Done</span>`;
  else if (isOver)    badges += `<span class="badge badge-overdue">⚠ Overdue</span>`;
  else if (isToday)   badges += `<span class="badge badge-today">📅 Today</span>`;
  else if (isSoon)    badges += `<span class="badge badge-overdue">⏰ Due Soon</span>`;

  // Due label
  const dueLabel = formatRelativeDate(due);
  const dueCls   = isOver ? 'overdue-txt' : isSoon ? 'soon-txt' : '';

  // Tags
  const tagsHTML = task.tags.length
    ? `<div class="task-tags">${task.tags.map(t=>`<span class="tag-chip">#${t}</span>`).join('')}</div>` : '';

  card.innerHTML = `
    <button class="task-check" onclick="toggleComplete('${task.id}')" title="${task.completed?'Mark incomplete':'Mark complete'}">
      ${task.completed ? '✓' : ''}
    </button>
    <div class="task-body">
      <div class="task-top">
        <span class="task-title">${escHTML(task.title)}</span>
        <div class="task-badges">${badges}</div>
      </div>
      ${task.desc ? `<div class="task-desc">${escHTML(task.desc)}</div>` : ''}
      <div class="task-meta">
        <span class="task-due ${dueCls}">🗓 ${dueLabel}</span>
        <span class="task-created">🕐 Created ${timeAgo(task.createdAt)}</span>
      </div>
      ${tagsHTML}
    </div>
    <div class="task-actions">
      <button class="task-btn edit" onclick="openEditModal('${task.id}')" title="Edit">✏️</button>
      <button class="task-btn delete" onclick="openDeleteModal('${task.id}')" title="Delete">🗑️</button>
    </div>
  `;
  return card;
}

// ── TOGGLE COMPLETE ────────────────────────────────────────────────────────
function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  filterAndRender();
  showToast(task.completed ? `✓ "${task.title}" marked done!` : `↩ "${task.title}" reopened.`,
            task.completed ? 'success' : 'info');
}

// ── EDIT ───────────────────────────────────────────────────────────────────
function setupEditForm() {
  document.getElementById('edit-form').addEventListener('submit', e => {
    e.preventDefault();
    const task = tasks.find(t => t.id === editingId);
    if (!task) return;
    task.title    = document.getElementById('edit-title').value.trim();
    task.desc     = document.getElementById('edit-desc').value.trim();
    task.due      = document.getElementById('edit-due').value;
    task.priority = document.getElementById('edit-priority').value;
    task.tags     = parseTags(document.getElementById('edit-tags').value);
    task.reminded = false;
    saveTasks();
    filterAndRender();
    closeEditModal();
    showToast('Task updated successfully! ✨', 'success');
  });
}

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  document.getElementById('edit-task-id').value = id;
  document.getElementById('edit-title').value    = task.title;
  document.getElementById('edit-desc').value     = task.desc;
  document.getElementById('edit-due').value      = task.due;
  document.getElementById('edit-priority').value = task.priority;
  document.getElementById('edit-tags').value     = task.tags.join(', ');
  document.getElementById('edit-modal').classList.remove('hidden');
}
function closeEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
  editingId = null;
}

// ── DELETE ─────────────────────────────────────────────────────────────────
function openDeleteModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  deletingId = id;
  document.getElementById('delete-task-name').textContent = task.title;
  document.getElementById('delete-modal').classList.remove('hidden');
}
function closeDeleteModal() {
  document.getElementById('delete-modal').classList.add('hidden');
  deletingId = null;
}
function confirmDelete() {
  if (!deletingId) return;
  const task = tasks.find(t => t.id === deletingId);
  tasks = tasks.filter(t => t.id !== deletingId);
  saveTasks();
  filterAndRender();
  closeDeleteModal();
  showToast(`"${task?.title}" deleted.`, 'warning');
}

// ── CLEAR ALL ──────────────────────────────────────────────────────────────
function openClearAllModal() { document.getElementById('clearall-modal').classList.remove('hidden'); }
function closeClearAllModal() { document.getElementById('clearall-modal').classList.add('hidden'); }
function clearAllTasks() {
  tasks = [];
  saveTasks();
  filterAndRender();
  closeClearAllModal();
  showToast('All tasks cleared.', 'warning');
}

// ── MODAL OVERLAY CLICK ────────────────────────────────────────────────────
function closeModalOverlay(e, id) {
  if (e.target.id === id) document.getElementById(id).classList.add('hidden');
}

// ── SEARCH ─────────────────────────────────────────────────────────────────
function clearSearch() {
  document.getElementById('search-input').value = '';
  filterAndRender();
}

// ── STATS ──────────────────────────────────────────────────────────────────
function updateStats() {
  const now = new Date();
  const total    = tasks.length;
  const done     = tasks.filter(t => t.completed).length;
  const pending  = tasks.filter(t => !t.completed).length;
  const overdue  = tasks.filter(t => !t.completed && new Date(t.due) < now).length;
  const todayC   = tasks.filter(t => isSameDay(new Date(t.due), now)).length;
  const upcoming = tasks.filter(t => {
    const d = new Date(t.due);
    return !t.completed && d > now && (d - now) <= 7*86400000;
  }).length;

  // Stats cards
  setCount('count-total',   total);
  setCount('count-done',    done);
  setCount('count-pending', pending);
  setCount('count-overdue', overdue);
  setCount('count-today',   todayC);
  setCount('count-upcoming',upcoming);

  // Progress bars (relative to total, capped at 100%)
  const pct = (n) => total > 0 ? Math.round((n/total)*100) : 0;
  setBar('bar-total',   100);
  setBar('bar-done',    pct(done));
  setBar('bar-pending', pct(pending));
  setBar('bar-overdue', pct(overdue));
  setBar('bar-today',   pct(todayC));
  setBar('bar-upcoming',pct(upcoming));

  // Filter tab badges
  setCount('tab-all',       total);
  setCount('tab-pending',   pending);
  setCount('tab-completed', done);
  setCount('tab-today',     todayC);
  setCount('tab-overdue',   overdue);
  setCount('tab-upcoming',  upcoming);

  // Footer mini-stats
  setCount('footer-total',  total);
  setCount('footer-done',   done);
  setCount('footer-pending',pending);
}
function setBar(id, pct) {
  const el = document.getElementById(id);
  if (el) el.style.width = pct + '%';
}
function setCount(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
function animateStatBump() {
  document.querySelectorAll('.stats-card').forEach(el => {
    el.style.transform = 'translateY(-6px) scale(1.03)';
    setTimeout(() => el.style.transform = '', 350);
  });
}
// Click a stats card → switch filter tab
function setFilterById(filter) {
  const tab = document.querySelector(`.ftab[data-filter="${filter}"]`);
  if (tab) setFilter(filter, tab);
}

// ── PROGRESS BAR ──────────────────────────────────────────────────────────
function renderProgressBar(filtered) {
  const existing = document.querySelector('.progress-wrap');
  if (existing) existing.remove();
  if (tasks.length === 0) return;

  const done  = tasks.filter(t => t.completed).length;
  const pct   = Math.round((done / tasks.length) * 100);
  const wrap  = document.createElement('div');
  wrap.className = 'progress-wrap glass-panel';
  wrap.innerHTML = `
    <div class="progress-hdr">
      <span>Overall Progress</span>
      <span>${done} / ${tasks.length} tasks completed (${pct}%)</span>
    </div>
    <div class="progress-bar">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>
  `;
  const controls = document.querySelector('.controls-panel');
  controls.insertAdjacentElement('afterend', wrap);
}

// ── REMINDERS ─────────────────────────────────────────────────────────────
function checkReminders() {
  const now = new Date();
  const upcoming = tasks.filter(t => {
    if (t.completed || t.reminded) return false;
    const diff = new Date(t.due) - now;
    return diff > 0 && diff <= 2 * 3600000; // within 2 hours
  });
  if (upcoming.length > 0) {
    const t = upcoming[0];
    const diff = Math.round((new Date(t.due) - now) / 60000);
    showReminderBanner(`⚡ Deadline approaching: "${t.title}" is due in ${diff} minute${diff !== 1 ? 's' : ''}!`);
    t.reminded = true;
    saveTasks();
  }
}
function showReminderBanner(msg) {
  document.getElementById('reminder-text').textContent = msg;
  document.getElementById('reminder-banner').classList.remove('hidden');
}
function closeReminderBanner() {
  document.getElementById('reminder-banner').classList.add('hidden');
}

// ── TOAST ──────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info') {
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  const container = document.getElementById('toast-container');
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// ── CLOCK ──────────────────────────────────────────────────────────────────
function startClock() {
  const el = document.getElementById('header-clock');
  const tick = () => {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-US', { hour12: false });
  };
  tick();
  setInterval(tick, 1000);
}

// ── STAR FIELD ─────────────────────────────────────────────────────────────
function buildStarField() {
  const canvas = document.getElementById('stars-canvas');
  const ctx    = canvas.getContext('2d');
  let stars    = [];
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  function initStars() {
    stars = Array.from({ length: 280 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.5 + 0.2,
      alpha: Math.random() * 0.8 + 0.2,
      speed: Math.random() * 0.3 + 0.05,
      twinkle: Math.random() * Math.PI * 2
    }));
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.twinkle += 0.018;
      const a = s.alpha * (0.6 + 0.4 * Math.sin(s.twinkle));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fill();
      s.y += s.speed * 0.12;
      if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
    });
    requestAnimationFrame(draw);
  }
  window.addEventListener('resize', () => { resize(); initStars(); });
  resize(); initStars(); draw(0);
}

// ── LIGHTNING ─────────────────────────────────────────────────────────────
function startLightningLoop() {
  const svg  = document.getElementById('lightning-svg');
  const main = document.getElementById('bolt-main');
  const br1  = document.getElementById('bolt-branch1');
  const br2  = document.getElementById('bolt-branch2');

  function randomBolt(x0, y0, x1, y1, jaggedness) {
    const pts = [[x0, y0]];
    const steps = 14 + Math.floor(Math.random() * 10);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const bx = x0 + (x1 - x0) * t + (Math.random() - 0.5) * jaggedness;
      const by = y0 + (y1 - y0) * t + (Math.random() - 0.5) * (jaggedness * 0.3);
      pts.push([bx, by]);
    }
    pts.push([x1, y1]);
    return 'M ' + pts.map(p => p.join(',')).join(' L ');
  }

  function flash() {
    const cx   = 160 + Math.random() * 80;
    const endX = cx  + (Math.random() - 0.5) * 120;
    main.setAttribute('d', randomBolt(cx, 0, endX, 900, 55));
    const bx1 = cx + (Math.random() - 0.5) * 40;
    const by1 = 200 + Math.random() * 300;
    br1.setAttribute('d', randomBolt(bx1, by1, bx1 + (Math.random() - 0.5) * 100, by1 + 200 + Math.random() * 200, 30));
    const bx2 = endX + (Math.random() - 0.5) * 40;
    const by2 = 400 + Math.random() * 250;
    br2.setAttribute('d', randomBolt(bx2, by2, bx2 + (Math.random() - 0.5) * 80, by2 + 100 + Math.random() * 180, 22));

    // Flash sequence
    svg.style.opacity = '1';
    setTimeout(() => svg.style.opacity = '0.15', 60);
    setTimeout(() => svg.style.opacity = '0.9', 100);
    setTimeout(() => svg.style.opacity = '0.05', 180);
    setTimeout(() => svg.style.opacity = '0.7', 220);
    setTimeout(() => svg.style.opacity = '0', 380);

    // Schedule next
    setTimeout(flash, 3000 + Math.random() * 6000);
  }
  setTimeout(flash, 1500);
}

// ── HELPERS ────────────────────────────────────────────────────────────────
function escHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function isSameDay(a, b) {
  return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}
function formatRelativeDate(date) {
  const now  = new Date();
  const diff = date - now;
  const days = Math.round(diff / 86400000);
  const opts = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  if (diff < 0) {
    const hrs = Math.abs(Math.round(diff / 3600000));
    return hrs < 24 ? `Overdue ${hrs}h ago` : `Overdue ${Math.abs(days)}d ago`;
  }
  if (days === 0) return 'Due Today at ' + date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  if (days === 1) return 'Due Tomorrow';
  if (days < 7)  return `In ${days} days (${date.toLocaleDateString([],opts)})`;
  return date.toLocaleDateString([], opts);
}
function timeAgo(iso) {
  const diff = Date.now() - new Date(iso);
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
