const API_BASE = '../api';

const loginScreen = document.getElementById('loginScreen');
const adminPanel = document.getElementById('adminPanel');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');
const uploadForm = document.getElementById('uploadForm');
const uploadMessage = document.getElementById('uploadMessage');
const galleryGrid = document.getElementById('galleryGrid');
const galleryCount = document.getElementById('galleryCount');
const galleryEmpty = document.getElementById('galleryEmpty');

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Ошибка запроса');
  }
  return data;
}

function showLoginError(text) {
  loginError.hidden = false;
  loginError.textContent = text;
}

function hideLoginError() {
  loginError.hidden = true;
  loginError.textContent = '';
}

function showUploadMessage(text, type) {
  uploadMessage.hidden = false;
  uploadMessage.textContent = text;
  uploadMessage.className = `admin-message admin-message--${type}`;
}

function hideUploadMessage() {
  uploadMessage.hidden = true;
}

function showAdminPanel(show) {
  loginScreen.hidden = show;
  adminPanel.hidden = !show;
}

async function checkAuth() {
  try {
    const data = await apiRequest(`${API_BASE}/auth.php?action=check`);
    showAdminPanel(Boolean(data.authenticated));
    if (data.authenticated) {
      await loadGallery();
    }
  } catch {
    showAdminPanel(false);
  }
}

function renderGallery(items) {
  galleryCount.textContent = String(items.length);
  galleryGrid.innerHTML = '';
  galleryEmpty.hidden = items.length > 0;

  items.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'admin-card';
    card.innerHTML = `
      <img class="admin-card__img" src="../${item.file}" alt="${escapeHtml(item.alt || 'Фото')}" loading="lazy">
      <div class="admin-card__body">
        <p class="admin-card__path">${escapeHtml(item.file)}</p>
        <button type="button" class="admin-btn admin-btn--danger admin-btn--full">Удалить</button>
      </div>
    `;

    card.querySelector('button').addEventListener('click', () => deletePhoto(item.id));
    galleryGrid.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadGallery() {
  const data = await apiRequest(`${API_BASE}/gallery.php`);
  renderGallery(data.gallery?.items || []);
}

loginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideLoginError();

  const password = document.getElementById('adminPassword').value;

  try {
    await apiRequest(`${API_BASE}/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', password }),
    });
    loginForm.reset();
    showAdminPanel(true);
    await loadGallery();
  } catch (error) {
    showLoginError(error.message || 'Неверный пароль');
  }
});

logoutBtn?.addEventListener('click', async () => {
  try {
    await apiRequest(`${API_BASE}/auth.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
  } finally {
    showAdminPanel(false);
  }
});

uploadForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideUploadMessage();

  const fileInput = document.getElementById('photoFile');
  const altInput = document.getElementById('photoAlt');
  const submitBtn = uploadForm.querySelector('[type="submit"]');

  if (!fileInput.files?.length) {
    showUploadMessage('Выберите файл', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('action', 'upload');
  formData.append('photo', fileInput.files[0]);
  formData.append('alt', altInput.value.trim() || 'Наша работа');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Загрузка…';

  try {
    const data = await apiRequest(`${API_BASE}/gallery.php`, {
      method: 'POST',
      body: formData,
    });
    uploadForm.reset();
    renderGallery(data.gallery?.items || []);
    showUploadMessage('Фото успешно добавлено', 'success');
  } catch (error) {
    showUploadMessage(error.message || 'Не удалось загрузить фото', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Загрузить';
  }
});

async function deletePhoto(id) {
  if (!confirm('Удалить это фото из галереи?')) return;

  try {
    const data = await apiRequest(`${API_BASE}/gallery.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    renderGallery(data.gallery?.items || []);
    showUploadMessage('Фото удалено', 'success');
  } catch (error) {
    showUploadMessage(error.message || 'Не удалось удалить фото', 'error');
  }
}

checkAuth();
