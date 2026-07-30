const CAT_LABELS = { web: 'WEB', design: 'DESIGN', video: 'VIDEO' };
let editingId = null;
let allProjectsCache = [];

function esc(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function apiGet(url) {
  const r = await fetch(url);
  return r.json();
}

async function apiDelete(url) {
  const r = await fetch(url, { method: 'DELETE' });
  return r.json();
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.querySelector('#toast-msg').textContent = msg;
  t.className = 'toast ' + type;
  t.querySelector('i').className = type === 'success' ? 'fa-solid fa-check-circle' : 'fa-solid fa-circle-xmark';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function switchView(v) {
  document.querySelectorAll('.view').forEach(el => {
    el.style.display = 'none';
  });

  const view = document.getElementById('view-' + v);
  if (view) view.style.display = 'block';

  document.querySelectorAll('.sidebar__link[data-view]').forEach(l => {
    l.classList.toggle('active', l.dataset.view === v);
  });

  document.getElementById('topbar-title').textContent = {
    dashboard: 'Dashboard',
    projects: 'Proyectos',
    'add-project': 'Nuevo Proyecto',
  }[v] || v;

  if (v === 'dashboard') loadDashboard();
  if (v === 'projects') loadProjects();
}

function previewFile(input, previewId) {
  const prev = document.getElementById(previewId);
  prev.innerHTML = '';

  if (!input.files || !input.files[0]) return;

  const f = input.files[0];
  if (f.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(f);
    prev.appendChild(img);
  } else if (f.type.startsWith('video/')) {
    const video = document.createElement('video');
    video.src = URL.createObjectURL(f);
    video.controls = true;
    prev.appendChild(video);
  }
}

function renderTable(projects, compact) {
  return `<table class="proj-table">
    <thead><tr>
      <th>IMG</th><th>TITULO</th><th>CATEGORIA</th>
      ${compact ? '' : '<th>TAGS</th>'}
      <th>DESTACADO</th><th>ACCIONES</th>
    </tr></thead>
    <tbody>
      ${projects.map(p => `<tr data-id="${esc(p._id)}">
        <td>${p.imageUrl ? `<img class="proj-img" src="${esc(p.imageUrl)}" alt="${esc(p.title)}"/>` : '<div class="proj-img-placeholder"><i class="fa-solid fa-image"></i></div>'}</td>
        <td><strong>${esc(p.title)}</strong></td>
        <td><span class="cat-badge">${CAT_LABELS[p.category] || esc(p.category)}</span></td>
        ${compact ? '' : '<td style="color:#666;font-size:.8rem">' + esc((p.tags || []).join(', ')) + '</td>'}
        <td>${p.featured ? '<i class="fa-solid fa-star" style="color:#D90429"></i>' : '-'}</td>
        <td><div class="actions-cell">
          <button class="btn btn-secondary btn-sm btn-edit" data-id="${esc(p._id)}"><i class="fa-solid fa-pen"></i></button>
          <button class="btn btn-danger btn-sm btn-delete" data-id="${esc(p._id)}"><i class="fa-solid fa-trash"></i></button>
        </div></td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

function attachTableEvents(container) {
  container.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Eliminar este proyecto?')) return;
      const id = btn.dataset.id;
      const res = await apiDelete('/admin/api/projects/' + id);
      if (res.success) {
        showToast('Proyecto eliminado');
        await loadDashboard();
        await loadProjects();
      } else {
        showToast('Error al eliminar', 'error');
      }
    });
  });

  container.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });
}

async function loadDashboard() {
  const data = await apiGet('/admin/api/projects');
  if (!data.success) return;

  const ps = data.projects;
  document.getElementById('stat-total').textContent = ps.length;
  document.getElementById('stat-web').textContent = ps.filter(p => p.category === 'web').length;
  document.getElementById('stat-design').textContent = ps.filter(p => p.category === 'design').length;
  document.getElementById('stat-video').textContent = ps.filter(p => p.category === 'video').length;

  const recent = ps.slice(0, 5);
  const body = document.getElementById('recent-projects-body');

  if (!recent.length) {
    body.innerHTML = '<div class="empty-state"><i class="fa-solid fa-folder-xmark"></i><p>SIN PROYECTOS AUN</p></div>';
    return;
  }

  body.innerHTML = renderTable(recent, true);
  attachTableEvents(body);
}

async function loadProjects() {
  const data = await apiGet('/admin/api/projects');
  const wrap = document.getElementById('projects-table-wrap');

  if (!data.success || !data.projects.length) {
    wrap.innerHTML = '<div class="empty-state"><i class="fa-solid fa-folder-xmark"></i><p>SIN PROYECTOS. AGREGA EL PRIMERO.</p></div>';
    return;
  }

  wrap.innerHTML = renderTable(data.projects, false);
  attachTableEvents(wrap);
}

async function openEditModal(id) {
  if (!allProjectsCache.length) {
    const d = await apiGet('/admin/api/projects');
    allProjectsCache = d.projects || [];
  }

  const p = allProjectsCache.find(x => x._id === id);
  if (!p) return;

  editingId = id;
  document.getElementById('ep-id').value = id;
  document.getElementById('ep-title').value = p.title || '';
  document.getElementById('ep-category').value = p.category || 'web';
  document.getElementById('ep-desc').value = p.description || '';
  document.getElementById('ep-tags').value = (p.tags || []).join(', ');
  document.getElementById('ep-link').value = p.link || '';
  document.getElementById('ep-video-url').value = p.videoUrl || '';
  document.getElementById('ep-order').value = p.order || 0;
  document.getElementById('ep-featured').checked = !!p.featured;
  document.getElementById('ep-preview').innerHTML = p.imageUrl
    ? `<img src="${esc(p.imageUrl)}" style="max-width:100px;max-height:80px;object-fit:cover"/>`
    : '';
  document.getElementById('ep-status').textContent = '';
  document.getElementById('edit-modal').classList.add('open');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('open');
  editingId = null;
  allProjectsCache = [];
}

function bindEvents() {
  document.querySelectorAll('.sidebar__link[data-view]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      switchView(link.dataset.view);
    });
  });

  document.getElementById('dashboard-new-btn').addEventListener('click', () => switchView('add-project'));
  document.getElementById('projects-add-btn').addEventListener('click', () => switchView('add-project'));
  document.getElementById('ap-cancel-btn').addEventListener('click', () => switchView('projects'));

  document.getElementById('ap-media').addEventListener('change', e => previewFile(e.target, 'ap-preview'));
  document.getElementById('ep-media').addEventListener('change', e => previewFile(e.target, 'ep-preview'));

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await fetch('/admin/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  });

  document.getElementById('edit-modal-close').addEventListener('click', closeEditModal);
  document.getElementById('edit-cancel-btn').addEventListener('click', closeEditModal);

  document.getElementById('add-project-form').addEventListener('submit', async e => {
    e.preventDefault();

    const submitBtn = document.getElementById('ap-submit');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> SUBIENDO...';

    const statusEl = document.getElementById('ap-status');
    statusEl.textContent = '';

    const formData = new FormData(e.target);
    formData.set('featured', document.getElementById('ap-featured').checked ? 'true' : 'false');

    try {
      const res = await fetch('/admin/api/projects', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.success) {
        showToast('Proyecto agregado con exito');
        e.target.reset();
        document.getElementById('ap-preview').innerHTML = '';
        switchView('projects');
      } else {
        statusEl.textContent = '> ERROR: ' + (data.error || 'No se pudo guardar');
        statusEl.style.color = 'var(--red)';
      }
    } catch {
      statusEl.textContent = '> ERROR DE CONEXION';
      statusEl.style.color = 'var(--red)';
    }

    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-upload"></i> CLASIFICAR PROYECTO';
  });

  document.getElementById('edit-project-form').addEventListener('submit', async e => {
    e.preventDefault();

    const statusEl = document.getElementById('ep-status');
    const formData = new FormData(e.target);
    formData.set('featured', document.getElementById('ep-featured').checked ? 'true' : 'false');

    try {
      const res = await fetch('/admin/api/projects/' + editingId, { method: 'PUT', body: formData });
      const data = await res.json();

      if (data.success) {
        showToast('Proyecto actualizado');
        closeEditModal();
        await loadProjects();
        await loadDashboard();
      } else {
        statusEl.textContent = '> ERROR: ' + (data.error || 'No se pudo actualizar');
        statusEl.style.color = 'var(--red)';
      }
    } catch {
      statusEl.textContent = '> ERROR DE CONEXION';
      statusEl.style.color = 'var(--red)';
    }
  });
}

async function initAuthAndLoad() {
  const check = await apiGet('/admin/check-auth');
  if (!check.authenticated) {
    window.location.href = '/admin/login';
    return;
  }

  document.getElementById('admin-greeting').textContent = `// OPERADOR: ${String(check.user || '').toUpperCase()}`;
  bindEvents();
  loadDashboard();
}

initAuthAndLoad();
