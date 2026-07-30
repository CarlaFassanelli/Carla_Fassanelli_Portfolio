const btn = document.getElementById('btn-login');
const errEl = document.getElementById('login-error');

async function doLogin() {
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;

  if (!username || !password) {
    errEl.textContent = '> INGRESA USUARIO Y CONTRASENA';
    return;
  }

  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> VERIFICANDO...';
  btn.disabled = true;

  try {
    const res = await fetch('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();
    if (data.success) {
      window.location.href = '/admin';
      return;
    }

    errEl.textContent = '> ' + (data.message || 'ACCESO DENEGADO');
  } catch {
    errEl.textContent = '> ERROR DE CONEXION';
  }

  btn.innerHTML = '<i class="fa-solid fa-lock-open"></i> ACCEDER';
  btn.disabled = false;
}

btn.addEventListener('click', doLogin);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});
