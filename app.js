// =========================================
// PLANORA – Smart To-Do List Application
// =========================================

const STORAGE_KEY = 'practice-tasks';
const THEME_KEY = 'planora-theme';

// DOM Elements
const form = document.getElementById('form');
const textInput = document.getElementById('text');
const prioritySelect = document.getElementById('prioritySelect');
const dueDateInput = document.getElementById('dueDateInput');
const list = document.getElementById('list');
const messageEl = document.getElementById('message');

const searchInput = document.getElementById('searchInput');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const filterButtons = document.querySelectorAll('[data-filter]');

const totalCountEl = document.getElementById('totalCount');
const completedCountEl = document.getElementById('completedCount');
const pendingCountEl = document.getElementById('pendingCount');
const navCountAllEl = document.getElementById('navCountAll');
const navCountPendingEl = document.getElementById('navCountPending');
const navCountCompletedEl = document.getElementById('navCountCompleted');

const progressPercentEl = document.getElementById('progressPercent');
const progressBarFillEl = document.getElementById('progressBarFill');
const progressBarTrackEl = document.getElementById('progressBarTrack');

const greetingTextEl = document.getElementById('greetingText');
const currentDateEl = document.getElementById('currentDate');

const emptyStateEl = document.getElementById('emptyState');
const emptyTitleEl = document.getElementById('emptyTitle');
const emptySubtitleEl = document.getElementById('emptySubtitle');

const themeToggleBtn = document.getElementById('themeToggleBtn');
const mobileThemeBtn = document.getElementById('mobileThemeBtn');
const themeLabelEl = document.getElementById('themeLabel');
const themeIconSunEl = document.getElementById('themeIconSun');
const themeIconMoonEl = document.getElementById('themeIconMoon');

const sidebarEl = document.getElementById('sidebar');
const sidebarBackdropEl = document.getElementById('sidebarBackdrop');
const openSidebarBtn = document.getElementById('openSidebarBtn');
const closeSidebarBtn = document.getElementById('closeSidebarBtn');

// Application State
let tasks = [];
let currentFilter = 'all';
let searchQuery = '';
let editingTaskId = null;
let messageTimer = null;

// =========================================
// Persistence Helpers (LocalStorage)
// =========================================

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

function normalizeTask(item) {
  if (typeof item === 'string') {
    const cleanText = item.trim();
    if (!cleanText) return null;
    return {
      id: createId(),
      text: cleanText,
      completed: false,
      priority: 'medium',
      dueDate: '',
      createdAt: Date.now()
    };
  }

  if (item && typeof item === 'object' && typeof item.text === 'string') {
    const cleanText = item.text.trim();
    if (!cleanText) return null;
    const validPriorities = ['high', 'medium', 'low'];
    return {
      id: typeof item.id === 'string' && item.id ? item.id : createId(),
      text: cleanText,
      completed: Boolean(item.completed),
      priority: validPriorities.includes(item.priority) ? item.priority : 'medium',
      dueDate: typeof item.dueDate === 'string' ? item.dueDate : '',
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now()
    };
  }

  return null;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '[]';
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) {
      tasks = saved.map(normalizeTask).filter(Boolean);
    }
  } catch {
    tasks = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// =========================================
// Date & Greeting Helpers
// =========================================

function getLocalTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDueDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
  return localDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function isTaskOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  return task.dueDate < getLocalTodayISO();
}

function updateDashboardHeader() {
  const now = new Date();
  const hour = now.getHours();

  let greeting = 'Good evening!';
  if (hour < 12) {
    greeting = 'Good morning!';
  } else if (hour < 17) {
    greeting = 'Good afternoon!';
  }

  greetingTextEl.textContent = greeting;
  currentDateEl.textContent = now.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// =========================================
// Feedback & Theme Helpers
// =========================================

function showMessage(text, type = 'info') {
  if (messageTimer) {
    clearTimeout(messageTimer);
    messageTimer = null;
  }

  messageEl.textContent = text;
  messageEl.classList.remove('is-error', 'is-success');

  if (type === 'error') {
    messageEl.classList.add('is-error');
  } else if (type === 'success') {
    messageEl.classList.add('is-success');
  }

  if (text) {
    messageTimer = setTimeout(() => {
      messageEl.textContent = '';
      messageEl.classList.remove('is-error', 'is-success');
    }, 3500);
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeLabelEl.textContent = 'Light Mode';
    themeIconSunEl.hidden = true;
    themeIconMoonEl.hidden = false;
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeLabelEl.textContent = 'Dark Mode';
    themeIconSunEl.hidden = false;
    themeIconMoonEl.hidden = true;
  }
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const nextTheme = isDark ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || savedTheme === 'light') {
    applyTheme(savedTheme);
  } else {
    applyTheme('light');
  }
}

// =========================================
// Mobile Sidebar Helpers
// =========================================

function openSidebar() {
  sidebarEl.classList.add('is-open');
  sidebarBackdropEl.hidden = false;
}

function closeSidebar() {
  sidebarEl.classList.remove('is-open');
  sidebarBackdropEl.hidden = true;
}

// =========================================
// Filtering, Stats & Rendering
// =========================================

function getVisibleTasks() {
  const query = searchQuery.trim().toLowerCase();

  return tasks.filter(task => {
    if (currentFilter === 'pending' && task.completed) return false;
    if (currentFilter === 'completed' && !task.completed) return false;
    if (query && !task.text.toLowerCase().includes(query)) return false;
    return true;
  });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalCountEl.textContent = String(total);
  completedCountEl.textContent = String(completed);
  pendingCountEl.textContent = String(pending);

  navCountAllEl.textContent = String(total);
  navCountPendingEl.textContent = String(pending);
  navCountCompletedEl.textContent = String(completed);

  progressPercentEl.textContent = `${percent}%`;
  progressBarFillEl.style.width = `${percent}%`;
  progressBarTrackEl.setAttribute('aria-valuenow', String(percent));

  clearCompletedBtn.disabled = completed === 0;
}

function updateFilterButtons() {
  filterButtons.forEach(btn => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle('active', isActive);
    if (btn.getAttribute('role') === 'tab') {
      btn.setAttribute('aria-selected', String(isActive));
    }
  });
}

function renderEmptyState(visibleCount) {
  if (visibleCount > 0) {
    emptyStateEl.hidden = true;
    return;
  }

  emptyStateEl.hidden = false;

  if (tasks.length === 0) {
    emptyTitleEl.textContent = 'No tasks yet';
    emptySubtitleEl.textContent = 'Add your first task above to start organizing your day.';
  } else if (searchQuery.trim()) {
    emptyTitleEl.textContent = 'No matching tasks';
    emptySubtitleEl.textContent = 'Try a different search keyword or clear your search filter.';
  } else if (currentFilter === 'completed') {
    emptyTitleEl.textContent = 'No completed tasks yet';
    emptySubtitleEl.textContent = 'Check off a task when you finish it to see it here.';
  } else if (currentFilter === 'pending') {
    emptyTitleEl.textContent = 'All caught up!';
    emptySubtitleEl.textContent = 'You have zero pending tasks right now.';
  } else {
    emptyTitleEl.textContent = 'No tasks to show';
    emptySubtitleEl.textContent = 'Add a new task to get started.';
  }
}

function createPriorityBadge(priority) {
  const badge = document.createElement('span');
  const labelMap = {
    high: 'High Priority',
    medium: 'Medium Priority',
    low: 'Low Priority'
  };
  badge.className = `badge badge-${priority}`;
  badge.textContent = labelMap[priority] || 'Medium Priority';
  return badge;
}

function createEditRow(task) {
  const editForm = document.createElement('form');
  editForm.className = 'edit-form';

  const inputRow = document.createElement('div');
  inputRow.className = 'edit-row';

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'edit-input';
  editInput.maxLength = 200;
  editInput.value = task.text;
  editInput.setAttribute('aria-label', 'Edit task title');

  const editPriority = document.createElement('select');
  editPriority.className = 'meta-select';
  editPriority.setAttribute('aria-label', 'Edit priority');
  [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' }
  ].forEach(optData => {
    const opt = document.createElement('option');
    opt.value = optData.value;
    opt.textContent = optData.label;
    if (optData.value === task.priority) opt.selected = true;
    editPriority.append(opt);
  });

  const editDate = document.createElement('input');
  editDate.type = 'date';
  editDate.className = 'meta-date';
  editDate.value = task.dueDate || '';
  editDate.setAttribute('aria-label', 'Edit due date');

  inputRow.append(editInput, editPriority, editDate);

  const actionsRow = document.createElement('div');
  actionsRow.className = 'edit-actions';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn-save-edit';
  saveBtn.textContent = 'Save Changes';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-cancel-edit';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.onclick = () => {
    editingTaskId = null;
    render();
  };

  actionsRow.append(saveBtn, cancelBtn);
  editForm.append(inputRow, actionsRow);

  editForm.onsubmit = event => {
    event.preventDefault();
    const updatedText = editInput.value.trim();
    if (!updatedText) {
      showMessage('Task title cannot be empty.', 'error');
      editInput.focus();
      return;
    }

    task.text = updatedText;
    task.priority = editPriority.value;
    task.dueDate = editDate.value;
    editingTaskId = null;
    save();
    render();
    showMessage('Task updated.', 'success');
  };

  editInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      editingTaskId = null;
      render();
    }
  });

  queueMicrotask(() => editInput.focus());
  return editForm;
}

function createTaskCard(task) {
  const row = document.createElement('li');
  const overdue = isTaskOverdue(task);

  row.className = 'task-card';
  if (task.completed) row.classList.add('is-completed');
  if (overdue) row.classList.add('is-overdue');

  if (editingTaskId === task.id) {
    row.append(createEditRow(task));
    return row;
  }

  const left = document.createElement('div');
  left.className = 'task-left';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'pending' : 'completed'}`);
  checkbox.onchange = () => {
    task.completed = checkbox.checked;
    save();
    render();
  };

  const body = document.createElement('div');
  body.className = 'task-body';

  const title = document.createElement('p');
  title.className = 'task-title';
  title.textContent = task.text;

  const badges = document.createElement('div');
  badges.className = 'task-badges';
  badges.append(createPriorityBadge(task.priority));

  if (task.dueDate) {
    const dateBadge = document.createElement('span');
    dateBadge.className = 'badge badge-date';
    dateBadge.textContent = `Due ${formatDueDate(task.dueDate)}`;
    badges.append(dateBadge);
  }

  if (overdue) {
    const overdueBadge = document.createElement('span');
    overdueBadge.className = 'badge badge-overdue';
    overdueBadge.textContent = 'Overdue';
    badges.append(overdueBadge);
  }

  body.append(title, badges);
  left.append(checkbox, body);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'action-btn';
  editBtn.textContent = 'Edit';
  editBtn.onclick = () => {
    editingTaskId = task.id;
    render();
  };

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'action-btn delete-btn';
  deleteBtn.textContent = 'Delete';
  deleteBtn.onclick = () => {
    tasks = tasks.filter(item => item.id !== task.id);
    if (editingTaskId === task.id) editingTaskId = null;
    save();
    render();
    showMessage('Task deleted.', 'info');
  };

  actions.append(editBtn, deleteBtn);
  row.append(left, actions);
  return row;
}

function render() {
  list.replaceChildren();
  const visibleTasks = getVisibleTasks();

  visibleTasks.forEach(task => {
    list.append(createTaskCard(task));
  });

  updateStats();
  updateFilterButtons();
  renderEmptyState(visibleTasks.length);
}

// =========================================
// Event Listeners
// =========================================

form.onsubmit = event => {
  event.preventDefault();
  const text = textInput.value.trim();

  if (!text) {
    textInput.classList.remove('input-error');
    void textInput.offsetWidth; // Restart shake animation
    textInput.classList.add('input-error');
    showMessage('Please enter a task before adding.', 'error');
    textInput.focus();
    return;
  }

  textInput.classList.remove('input-error');

  const newTask = {
    id: createId(),
    text,
    completed: false,
    priority: prioritySelect.value,
    dueDate: dueDateInput.value,
    createdAt: Date.now()
  };

  tasks.unshift(newTask);
  if (currentFilter === 'completed') {
    currentFilter = 'all';
  }
  save();
  render();

  textInput.value = '';
  dueDateInput.value = '';
  prioritySelect.value = 'medium';
  textInput.focus();
  showMessage('Task added!', 'success');
};

textInput.addEventListener('input', () => {
  if (textInput.classList.contains('input-error') && textInput.value.trim()) {
    textInput.classList.remove('input-error');
  }
});

searchInput.addEventListener('input', event => {
  searchQuery = event.target.value;
  render();
});

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter || 'all';
    closeSidebar();
    render();
  });
});

clearCompletedBtn.addEventListener('click', () => {
  const completedCount = tasks.filter(task => task.completed).length;
  if (completedCount === 0) return;

  tasks = tasks.filter(task => !task.completed);
  save();
  render();
  showMessage(`Cleared ${completedCount} completed ${completedCount === 1 ? 'task' : 'tasks'}.`, 'info');
});

themeToggleBtn.addEventListener('click', toggleTheme);
mobileThemeBtn.addEventListener('click', toggleTheme);

openSidebarBtn.addEventListener('click', openSidebar);
closeSidebarBtn.addEventListener('click', closeSidebar);
sidebarBackdropEl.addEventListener('click', closeSidebar);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && sidebarEl.classList.contains('is-open')) {
    closeSidebar();
  }
});

// =========================================
// Initialize App
// =========================================

loadTheme();
updateDashboardHeader();
load();
render();
