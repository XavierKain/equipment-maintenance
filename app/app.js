// ============================================================
// MaintainIt — Equipment Maintenance Tracker (PWA)
// ============================================================

// --- IndexedDB Setup ---
const DB_NAME = 'MaintainItDB';
const DB_VERSION = 1;
let db;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('equipment')) {
        d.createObjectStore('equipment', { keyPath: 'id' });
      }
      if (!d.objectStoreNames.contains('tasks')) {
        const ts = d.createObjectStore('tasks', { keyPath: 'id' });
        ts.createIndex('equipmentId', 'equipmentId', { unique: false });
      }
      if (!d.objectStoreNames.contains('logs')) {
        const ls = d.createObjectStore('logs', { keyPath: 'id' });
        ls.createIndex('equipmentId', 'equipmentId', { unique: false });
        ls.createIndex('taskId', 'taskId', { unique: false });
      }
      if (!d.objectStoreNames.contains('settings')) {
        d.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(db); };
    req.onerror = (e) => reject(e.target.error);
  });
}

function dbPut(store, data) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(data);
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

function dbGet(store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

function dbGetAll(store) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

function dbDelete(store, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}

function dbGetByIndex(store, indexName, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const idx = tx.objectStore(store).index(indexName);
    const req = idx.getAll(value);
    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// --- Date helpers ---
function today() {
  return new Date().toISOString().split('T')[0];
}

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function calcNextDue(lastDone, frequency, customDays) {
  const intervals = { daily: 1, weekly: 7, monthly: 30, annually: 365, custom: customDays || 30 };
  return addDays(lastDone, intervals[frequency] || 30);
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// --- Category icons ---
const CATEGORY_ICONS = {
  Kitchen: '🍳', HVAC: '❄️', Electrical: '⚡', Vehicle: '🚗', Other: '🔧'
};

// --- View management ---
let currentView = 'dashboard';

function showView(name, data) {
  currentView = name;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.bottom-nav button').forEach(b => b.classList.remove('active'));

  if (name === 'dashboard') {
    document.getElementById('viewDashboard').classList.add('active');
    document.getElementById('navDashboard').classList.add('active');
    document.getElementById('headerTitle').textContent = 'MaintainIt';
    renderDashboard();
  } else if (name === 'equipment') {
    document.getElementById('viewEquipment').classList.add('active');
    document.getElementById('navEquipment').classList.add('active');
    document.getElementById('headerTitle').textContent = 'Equipment';
    renderEquipmentList();
  } else if (name === 'equipmentDetail') {
    document.getElementById('viewEquipmentDetail').classList.add('active');
    document.getElementById('navEquipment').classList.add('active');
    document.getElementById('headerTitle').textContent = 'Details';
    renderEquipmentDetail(data);
  } else if (name === 'settings') {
    document.getElementById('viewSettings').classList.add('active');
    document.getElementById('navSettings').classList.add('active');
    document.getElementById('headerTitle').textContent = 'Settings';
    loadSettings();
  }
}

// --- Modal ---
function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
}

// --- Dashboard ---
async function renderDashboard() {
  const equipment = await dbGetAll('equipment');
  const tasks = await dbGetAll('tasks');
  const t = today();

  if (equipment.length === 0) {
    document.getElementById('dashboardList').innerHTML = '';
    document.getElementById('dashboardEmpty').style.display = 'block';
    document.getElementById('statOverdue').textContent = '0';
    document.getElementById('statDue').textContent = '0';
    document.getElementById('statOk').textContent = '0';
    return;
  }

  document.getElementById('dashboardEmpty').style.display = 'none';

  const equipMap = {};
  equipment.forEach(e => equipMap[e.id] = e);

  const overdue = [];
  const dueSoon = [];
  const ok = [];

  const settings = await dbGet('settings', 'notifications');
  const reminderDays = (settings && settings.reminderDays) || 3;

  tasks.forEach(task => {
    const equip = equipMap[task.equipmentId];
    if (!equip) return;
    const diff = daysBetween(t, task.nextDue);
    const item = { task, equip, diff };

    if (diff < 0) overdue.push(item);
    else if (diff <= reminderDays + 4) dueSoon.push(item);
    else ok.push(item);
  });

  overdue.sort((a, b) => a.diff - b.diff);
  dueSoon.sort((a, b) => a.diff - b.diff);
  ok.sort((a, b) => a.diff - b.diff);

  document.getElementById('statOverdue').textContent = overdue.length;
  document.getElementById('statDue').textContent = dueSoon.length;
  document.getElementById('statOk').textContent = ok.length;

  let html = '';

  if (overdue.length) {
    html += '<div class="section-header" style="color:#dc2626">⚠️ Overdue</div>';
    overdue.forEach(i => { html += dashboardTaskRow(i, 'overdue'); });
  }
  if (dueSoon.length) {
    html += '<div class="section-header" style="color:#ea580c;margin-top:16px">🔔 Due Soon</div>';
    dueSoon.forEach(i => { html += dashboardTaskRow(i, 'due'); });
  }
  if (ok.length) {
    html += '<div class="section-header" style="color:#16a34a;margin-top:16px">✅ Up to Date</div>';
    ok.forEach(i => { html += dashboardTaskRow(i, 'ok'); });
  }

  document.getElementById('dashboardList').innerHTML = html;
}

function dashboardTaskRow(item, status) {
  const { task, equip, diff } = item;
  const icon = CATEGORY_ICONS[equip.category] || '🔧';
  const statusClass = status === 'overdue' ? 'badge-overdue' : status === 'due' ? 'badge-due' : 'badge-ok';
  const dateLabel = diff < 0 ? `${Math.abs(diff)}d overdue` : diff === 0 ? 'Due today' : `in ${diff}d`;
  const dateColor = status === 'overdue' ? '#dc2626' : status === 'due' ? '#ea580c' : '#16a34a';

  return `<div class="task-row" onclick="openLogModal('${task.id}')">
    <div class="equipment-photo-placeholder">${icon}</div>
    <div class="task-info">
      <div class="task-name">${esc(task.name)}</div>
      <div class="task-equipment">${esc(equip.name)}</div>
    </div>
    <div>
      <span class="badge ${statusClass}">${dateLabel}</span>
    </div>
  </div>`;
}

// --- Log maintenance modal ---
async function openLogModal(taskId) {
  const task = await dbGet('tasks', taskId);
  if (!task) return;
  const equip = await dbGet('equipment', task.equipmentId);

  const html = `
    <div style="margin-bottom:16px;padding:12px;background:#f8fafc;border-radius:8px">
      <div style="font-weight:600">${esc(task.name)}</div>
      <div style="font-size:13px;color:#64748b">${esc(equip ? equip.name : 'Unknown')} &middot; Due: ${formatDate(task.nextDue)}</div>
    </div>
    <form onsubmit="submitLog(event, '${taskId}')">
      <div class="form-group">
        <label>Date Completed</label>
        <input type="date" id="logDate" value="${today()}" required>
      </div>
      <div class="form-group">
        <label>Notes (optional)</label>
        <textarea id="logNotes" placeholder="What was done, parts replaced, etc."></textarea>
      </div>
      <div class="form-group">
        <label>Photo (optional)</label>
        <input type="file" id="logPhoto" accept="image/*" capture="environment" onchange="previewLogPhoto(this)">
        <img id="logPhotoPreview" class="photo-preview" style="display:none">
      </div>
      <button type="submit" class="btn btn-primary btn-full">Mark as Done</button>
    </form>`;

  openModal('Log Maintenance', html);
}

function previewLogPhoto(input) {
  const preview = document.getElementById('logPhotoPreview');
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => { preview.src = e.target.result; preview.style.display = 'block'; };
    reader.readAsDataURL(input.files[0]);
  }
}

async function submitLog(e, taskId) {
  e.preventDefault();
  const date = document.getElementById('logDate').value;
  const notes = document.getElementById('logNotes').value;
  const photoInput = document.getElementById('logPhoto');
  let photo = null;

  if (photoInput.files && photoInput.files[0]) {
    photo = await readFileAsDataURL(photoInput.files[0]);
  }

  const task = await dbGet('tasks', taskId);
  if (!task) return;

  // Create log entry
  const log = {
    id: uid(),
    taskId: task.id,
    equipmentId: task.equipmentId,
    taskName: task.name,
    date,
    notes,
    photo,
    createdAt: new Date().toISOString()
  };
  await dbPut('logs', log);

  // Update task next due
  task.lastDone = date;
  task.nextDue = calcNextDue(date, task.frequency, task.customDays);
  await dbPut('tasks', task);

  closeModal();
  renderDashboard();
}

function readFileAsDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}

// --- Equipment list ---
async function renderEquipmentList() {
  const equipment = await dbGetAll('equipment');

  if (equipment.length === 0) {
    document.getElementById('equipmentList').innerHTML = '';
    document.getElementById('equipmentEmpty').style.display = 'block';
    return;
  }

  document.getElementById('equipmentEmpty').style.display = 'none';
  const tasks = await dbGetAll('tasks');
  const t = today();

  let html = '';
  equipment.sort((a, b) => a.name.localeCompare(b.name));

  for (const eq of equipment) {
    const eqTasks = tasks.filter(t => t.equipmentId === eq.id);
    const icon = CATEGORY_ICONS[eq.category] || '🔧';
    const overdueCount = eqTasks.filter(t => daysBetween(today(), t.nextDue) < 0).length;
    const statusBadge = overdueCount > 0
      ? `<span class="badge badge-overdue">${overdueCount} overdue</span>`
      : `<span class="badge badge-ok">${eqTasks.length} tasks</span>`;

    const photoHtml = eq.photo
      ? `<img src="${eq.photo}" class="equipment-photo" alt="${esc(eq.name)}">`
      : `<div class="equipment-photo-placeholder">${icon}</div>`;

    html += `<div class="card" style="display:flex;gap:12px;align-items:center;cursor:pointer" onclick="showView('equipmentDetail','${eq.id}')">
      ${photoHtml}
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:15px">${esc(eq.name)}</div>
        <div style="font-size:12px;color:#94a3b8">${esc(eq.category)}${eq.serialNumber ? ' · ' + esc(eq.serialNumber) : ''}</div>
      </div>
      ${statusBadge}
    </div>`;
  }

  document.getElementById('equipmentList').innerHTML = html;
}

// --- Add equipment modal ---
function openAddEquipment() {
  const html = `
    <form onsubmit="submitEquipment(event)">
      <div class="form-group">
        <label>Equipment Name *</label>
        <input type="text" id="eqName" placeholder="e.g. Walk-in Freezer" required>
      </div>
      <div class="form-group">
        <label>Category</label>
        <select id="eqCategory">
          <option value="Kitchen">🍳 Kitchen</option>
          <option value="HVAC">❄️ HVAC</option>
          <option value="Electrical">⚡ Electrical</option>
          <option value="Vehicle">🚗 Vehicle</option>
          <option value="Other">🔧 Other</option>
        </select>
      </div>
      <div class="form-group">
        <label>Purchase Date</label>
        <input type="date" id="eqPurchaseDate">
      </div>
      <div class="form-group">
        <label>Serial Number (optional)</label>
        <input type="text" id="eqSerial" placeholder="e.g. SN-12345">
      </div>
      <div class="form-group">
        <label>Photo (optional)</label>
        <input type="file" id="eqPhoto" accept="image/*" capture="environment" onchange="previewEqPhoto(this)">
        <img id="eqPhotoPreview" class="photo-preview" style="display:none">
      </div>
      <button type="submit" class="btn btn-primary btn-full">Add Equipment</button>
    </form>`;

  openModal('Add Equipment', html);
}

function previewEqPhoto(input) {
  const preview = document.getElementById('eqPhotoPreview');
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => { preview.src = e.target.result; preview.style.display = 'block'; };
    reader.readAsDataURL(input.files[0]);
  }
}

async function submitEquipment(e) {
  e.preventDefault();
  const photoInput = document.getElementById('eqPhoto');
  let photo = null;
  if (photoInput.files && photoInput.files[0]) {
    photo = await readFileAsDataURL(photoInput.files[0]);
  }

  const eq = {
    id: uid(),
    name: document.getElementById('eqName').value.trim(),
    category: document.getElementById('eqCategory').value,
    purchaseDate: document.getElementById('eqPurchaseDate').value || null,
    serialNumber: document.getElementById('eqSerial').value.trim() || null,
    photo,
    createdAt: new Date().toISOString()
  };

  await dbPut('equipment', eq);
  closeModal();
  if (currentView === 'equipment') renderEquipmentList();
  else showView('equipment');
}

// --- Equipment detail ---
async function renderEquipmentDetail(eqId) {
  const eq = await dbGet('equipment', eqId);
  if (!eq) { showView('equipment'); return; }

  const tasks = await dbGetByIndex('tasks', 'equipmentId', eqId);
  const logs = await dbGetByIndex('logs', 'equipmentId', eqId);
  const t = today();
  const icon = CATEGORY_ICONS[eq.category] || '🔧';

  const photoHtml = eq.photo
    ? `<img src="${eq.photo}" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;margin-bottom:16px">`
    : '';

  let tasksHtml = '';
  tasks.sort((a, b) => daysBetween(t, a.nextDue) - daysBetween(t, b.nextDue));

  tasks.forEach(task => {
    const diff = daysBetween(t, task.nextDue);
    const status = diff < 0 ? 'overdue' : diff <= 7 ? 'due' : 'ok';
    const statusClass = status === 'overdue' ? 'badge-overdue' : status === 'due' ? 'badge-due' : 'badge-ok';
    const dateLabel = diff < 0 ? `${Math.abs(diff)}d overdue` : diff === 0 ? 'Due today' : `in ${diff}d`;

    tasksHtml += `<div class="task-row">
      <div class="task-info" onclick="openLogModal('${task.id}')" style="cursor:pointer">
        <div class="task-name">${esc(task.name)}</div>
        <div class="task-equipment">${esc(task.frequency)}${task.notes ? ' · ' + esc(task.notes) : ''}</div>
      </div>
      <span class="badge ${statusClass}">${dateLabel}</span>
      <button class="btn btn-danger btn-sm" onclick="deleteTask('${task.id}','${eqId}')" style="padding:4px 8px;font-size:11px">✕</button>
    </div>`;
  });

  // History
  logs.sort((a, b) => new Date(b.date) - new Date(a.date));
  let historyHtml = '';
  logs.slice(0, 20).forEach(log => {
    historyHtml += `<div class="history-entry">
      <div class="date">${formatDate(log.date)}</div>
      <div class="task">${esc(log.taskName)}</div>
      ${log.notes ? `<div class="notes">${esc(log.notes)}</div>` : ''}
      ${log.photo ? `<img src="${log.photo}" style="width:80px;height:60px;object-fit:cover;border-radius:6px;margin-top:6px">` : ''}
    </div>`;
  });

  document.getElementById('equipmentDetailContent').innerHTML = `
    <button class="btn btn-secondary btn-sm" onclick="showView('equipment')" style="margin-bottom:12px">&larr; Back</button>
    ${photoHtml}
    <div class="card">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">
        <span style="font-size:32px">${icon}</span>
        <div>
          <div style="font-size:20px;font-weight:700">${esc(eq.name)}</div>
          <div style="font-size:13px;color:#94a3b8">${esc(eq.category)}${eq.serialNumber ? ' · SN: ' + esc(eq.serialNumber) : ''}</div>
        </div>
      </div>
      ${eq.purchaseDate ? `<div style="font-size:13px;color:#64748b">Purchased: ${formatDate(eq.purchaseDate)}</div>` : ''}
    </div>

    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">
      <button class="btn btn-primary btn-sm" onclick="openAddTask('${eq.id}')">+ Add Task</button>
      <button class="btn btn-secondary btn-sm" onclick="exportEquipmentPDF('${eq.id}')">📄 Export PDF</button>
      <button class="btn btn-secondary btn-sm" onclick="openEditEquipment('${eq.id}')">✏️ Edit</button>
      <button class="btn btn-danger btn-sm" onclick="deleteEquipment('${eq.id}')">🗑 Delete</button>
    </div>

    <div class="section-header">Maintenance Tasks (${tasks.length})</div>
    ${tasksHtml || '<div style="color:#94a3b8;font-size:14px;padding:12px">No tasks yet. Add your first maintenance task.</div>'}

    <div class="section-header" style="margin-top:20px">History (${logs.length})</div>
    ${historyHtml || '<div style="color:#94a3b8;font-size:14px;padding:12px">No maintenance logged yet.</div>'}
  `;
}

// --- Add task modal ---
function openAddTask(eqId) {
  const html = `
    <form onsubmit="submitTask(event, '${eqId}')">
      <div class="form-group">
        <label>Task Name *</label>
        <input type="text" id="taskName" placeholder="e.g. Oil change, Filter replacement" required>
      </div>
      <div class="form-group">
        <label>Frequency</label>
        <select id="taskFrequency" onchange="toggleCustomDays(this.value)">
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly" selected>Monthly</option>
          <option value="annually">Annually</option>
          <option value="custom">Every X days</option>
        </select>
      </div>
      <div class="form-group" id="customDaysGroup" style="display:none">
        <label>Every how many days?</label>
        <input type="number" id="taskCustomDays" min="1" value="14" placeholder="e.g. 14">
      </div>
      <div class="form-group">
        <label>Last Done</label>
        <input type="date" id="taskLastDone" value="${today()}">
      </div>
      <div class="form-group">
        <label>Notes (optional)</label>
        <textarea id="taskNotes" placeholder="Any details about this task"></textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Add Task</button>
    </form>`;

  openModal('Add Maintenance Task', html);
}

function toggleCustomDays(val) {
  document.getElementById('customDaysGroup').style.display = val === 'custom' ? 'block' : 'none';
}

async function submitTask(e, eqId) {
  e.preventDefault();
  const frequency = document.getElementById('taskFrequency').value;
  const customDays = parseInt(document.getElementById('taskCustomDays').value) || 30;
  const lastDone = document.getElementById('taskLastDone').value || today();

  const task = {
    id: uid(),
    equipmentId: eqId,
    name: document.getElementById('taskName').value.trim(),
    frequency,
    customDays: frequency === 'custom' ? customDays : null,
    lastDone,
    nextDue: calcNextDue(lastDone, frequency, customDays),
    notes: document.getElementById('taskNotes').value.trim() || null,
    createdAt: new Date().toISOString()
  };

  await dbPut('tasks', task);
  closeModal();
  renderEquipmentDetail(eqId);
}

async function deleteTask(taskId, eqId) {
  if (!confirm('Delete this maintenance task?')) return;
  await dbDelete('tasks', taskId);
  renderEquipmentDetail(eqId);
}

// --- Edit equipment ---
async function openEditEquipment(eqId) {
  const eq = await dbGet('equipment', eqId);
  if (!eq) return;

  const html = `
    <form onsubmit="submitEditEquipment(event, '${eqId}')">
      <div class="form-group">
        <label>Equipment Name *</label>
        <input type="text" id="editEqName" value="${esc(eq.name)}" required>
      </div>
      <div class="form-group">
        <label>Category</label>
        <select id="editEqCategory">
          ${['Kitchen','HVAC','Electrical','Vehicle','Other'].map(c =>
            `<option value="${c}" ${eq.category === c ? 'selected' : ''}>${CATEGORY_ICONS[c]} ${c}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Purchase Date</label>
        <input type="date" id="editEqPurchaseDate" value="${eq.purchaseDate || ''}">
      </div>
      <div class="form-group">
        <label>Serial Number</label>
        <input type="text" id="editEqSerial" value="${eq.serialNumber || ''}">
      </div>
      <div class="form-group">
        <label>Photo</label>
        <input type="file" id="editEqPhoto" accept="image/*" capture="environment">
        ${eq.photo ? '<p style="font-size:12px;color:#64748b;margin-top:4px">Current photo will be kept if no new one is selected.</p>' : ''}
      </div>
      <button type="submit" class="btn btn-primary btn-full">Save Changes</button>
    </form>`;

  openModal('Edit Equipment', html);
}

async function submitEditEquipment(e, eqId) {
  e.preventDefault();
  const eq = await dbGet('equipment', eqId);
  if (!eq) return;

  eq.name = document.getElementById('editEqName').value.trim();
  eq.category = document.getElementById('editEqCategory').value;
  eq.purchaseDate = document.getElementById('editEqPurchaseDate').value || null;
  eq.serialNumber = document.getElementById('editEqSerial').value.trim() || null;

  const photoInput = document.getElementById('editEqPhoto');
  if (photoInput.files && photoInput.files[0]) {
    eq.photo = await readFileAsDataURL(photoInput.files[0]);
  }

  await dbPut('equipment', eq);
  closeModal();
  renderEquipmentDetail(eqId);
}

async function deleteEquipment(eqId) {
  if (!confirm('Delete this equipment and all its tasks and history? This cannot be undone.')) return;

  // Delete related tasks and logs
  const tasks = await dbGetByIndex('tasks', 'equipmentId', eqId);
  const logs = await dbGetByIndex('logs', 'equipmentId', eqId);
  for (const t of tasks) await dbDelete('tasks', t.id);
  for (const l of logs) await dbDelete('logs', l.id);
  await dbDelete('equipment', eqId);

  showView('equipment');
}

// --- PDF Export ---
async function exportEquipmentPDF(eqId) {
  const eq = await dbGet('equipment', eqId);
  if (!eq) return;

  const tasks = await dbGetByIndex('tasks', 'equipmentId', eqId);
  const logs = await dbGetByIndex('logs', 'equipmentId', eqId);
  logs.sort((a, b) => new Date(b.date) - new Date(a.date));

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  doc.text('Maintenance Report', 14, y);
  y += 10;

  doc.setFontSize(14);
  doc.text(eq.name, 14, y);
  y += 7;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Category: ${eq.category}`, 14, y); y += 5;
  if (eq.serialNumber) { doc.text(`Serial: ${eq.serialNumber}`, 14, y); y += 5; }
  if (eq.purchaseDate) { doc.text(`Purchase Date: ${formatDate(eq.purchaseDate)}`, 14, y); y += 5; }
  doc.text(`Report Generated: ${formatDate(today())}`, 14, y); y += 10;

  // Tasks
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Maintenance Schedule', 14, y); y += 7;

  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  tasks.forEach(task => {
    if (y > 270) { doc.addPage(); y = 20; }
    doc.text(`• ${task.name} — ${task.frequency}${task.frequency === 'custom' ? ' (' + task.customDays + ' days)' : ''} — Next due: ${formatDate(task.nextDue)}`, 14, y);
    y += 5;
  });
  y += 5;

  // History
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  if (y > 260) { doc.addPage(); y = 20; }
  doc.text('Maintenance History', 14, y); y += 7;

  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  if (logs.length === 0) {
    doc.text('No maintenance records logged yet.', 14, y); y += 5;
  } else {
    logs.forEach(log => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(`${formatDate(log.date)} — ${log.taskName}${log.notes ? ': ' + log.notes : ''}`, 14, y);
      y += 5;
    });
  }

  doc.save(`maintenance-report-${eq.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.pdf`);
}

// --- Notifications ---
async function toggleNotifications(enabled) {
  if (enabled) {
    if (!('Notification' in window)) {
      alert('Notifications are not supported in this browser.');
      document.getElementById('toggleNotifications').checked = false;
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      document.getElementById('toggleNotifications').checked = false;
      return;
    }
  }
  await saveSettings();
}

async function saveSettings() {
  const settings = {
    key: 'notifications',
    enabled: document.getElementById('toggleNotifications').checked,
    reminderDays: parseInt(document.getElementById('reminderDays').value) || 3
  };
  await dbPut('settings', settings);
}

async function loadSettings() {
  const settings = await dbGet('settings', 'notifications');
  if (settings) {
    document.getElementById('toggleNotifications').checked = settings.enabled || false;
    document.getElementById('reminderDays').value = settings.reminderDays || 3;
  }
}

async function checkAndNotify() {
  const settings = await dbGet('settings', 'notifications');
  if (!settings || !settings.enabled) return;
  if (Notification.permission !== 'granted') return;

  const tasks = await dbGetAll('tasks');
  const equipment = await dbGetAll('equipment');
  const equipMap = {};
  equipment.forEach(e => equipMap[e.id] = e);

  const t = today();
  const reminderDays = settings.reminderDays || 3;

  tasks.forEach(task => {
    const diff = daysBetween(t, task.nextDue);
    const equip = equipMap[task.equipmentId];
    if (!equip) return;

    if (diff < 0) {
      new Notification('⚠️ Overdue Maintenance', {
        body: `${task.name} on ${equip.name} is ${Math.abs(diff)} days overdue!`,
        icon: '🔧',
        tag: `overdue-${task.id}`
      });
    } else if (diff <= reminderDays) {
      new Notification('🔔 Maintenance Due Soon', {
        body: `${task.name} on ${equip.name} is due ${diff === 0 ? 'today' : 'in ' + diff + ' days'}.`,
        icon: '🔧',
        tag: `due-${task.id}`
      });
    }
  });
}

// --- Data export / import ---
async function exportAllData() {
  const data = {
    equipment: await dbGetAll('equipment'),
    tasks: await dbGetAll('tasks'),
    logs: await dbGetAll('logs'),
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `maintainit-backup-${today()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importData(input) {
  if (!input.files || !input.files[0]) return;
  if (!confirm('This will merge imported data with existing data. Continue?')) return;

  const text = await input.files[0].text();
  const data = JSON.parse(text);

  if (data.equipment) for (const item of data.equipment) await dbPut('equipment', item);
  if (data.tasks) for (const item of data.tasks) await dbPut('tasks', item);
  if (data.logs) for (const item of data.logs) await dbPut('logs', item);

  alert('Data imported successfully.');
  showView(currentView);
  input.value = '';
}

async function deleteAllData() {
  if (!confirm('Are you sure you want to delete ALL data? This cannot be undone.')) return;
  if (!confirm('Really delete everything?')) return;

  const stores = ['equipment', 'tasks', 'logs'];
  for (const store of stores) {
    const items = await dbGetAll(store);
    for (const item of items) await dbDelete(store, item.id);
  }

  alert('All data deleted.');
  showView('dashboard');
}

// --- Utility ---
function esc(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// --- Init ---
async function init() {
  await openDB();

  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  renderDashboard();

  // Check notifications periodically
  checkAndNotify();
  setInterval(checkAndNotify, 3600000); // every hour
}

init();
