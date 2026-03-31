// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();
  setupAuthForms();
});

// Update UI based on auth status
function updateAuthUI() {
  const isLoggedIn = authAPI.isAuthenticated();
  const user = authAPI.getUser();
  const authButtons = document.getElementById('authButtons');
  const userMenu = document.getElementById('userMenu');

  if (isLoggedIn && user) {
    if (authButtons) authButtons.style.display = 'none';
    if (userMenu) {
      userMenu.style.display = 'flex';
      const userNameSpan = document.getElementById('userName');
      if (userNameSpan) userNameSpan.textContent = user.name;
    }
  } else {
    if (authButtons) authButtons.style.display = 'flex';
    if (userMenu) userMenu.style.display = 'none';
  }
}

// Setup login form
function setupAuthForms() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      try {
        const result = await authAPI.login({ email, password });
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify({
          id: result._id,
          name: result.name,
          email: result.email
        }));
        showAlert('تم تسجيل الدخول بنجاح', 'success');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      } catch (error) {
        showAlert(error.message, 'error');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;

      if (password !== confirmPassword) {
        showAlert('كلمات المرور غير متطابقة', 'error');
        return;
      }

      try {
        const result = await authAPI.register({ name, email, password });
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify({
          id: result._id,
          name: result.name,
          email: result.email
        }));
        showAlert('تم إنشاء الحساب بنجاح', 'success');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      } catch (error) {
        showAlert(error.message, 'error');
      }
    });
  }
}

// Logout function
function logout() {
  authAPI.logout();
}

// Show alert message
function showAlert(message, type) {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;

  const container = document.querySelector('.container');
  if (container) {
    container.insertBefore(alertDiv, container.firstChild);
    setTimeout(() => {
      alertDiv.remove();
    }, 3000);
  }
}
