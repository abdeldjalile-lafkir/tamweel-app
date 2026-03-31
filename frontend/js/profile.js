document.addEventListener('DOMContentLoaded', () => {
    initProfilePage();
});

async function initProfilePage() {
    if (!authAPI.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    await loadUserProfile();
    setupProfileForm();
    setupPasswordForm();
}

async function loadUserProfile() {
    try {
        const user = await authAPI.getMe();
        
        const avatarEl = document.getElementById('profileAvatar');
        const nameEl = document.getElementById('profileName');
        const emailEl = document.getElementById('profileEmail');
        const joinedEl = document.getElementById('profileJoined');
        
        if (avatarEl) {
            avatarEl.textContent = user.name.charAt(0).toUpperCase();
        }
        if (nameEl) nameEl.textContent = user.name;
        if (emailEl) emailEl.textContent = user.email;
        if (joinedEl) {
            const date = new Date(user.createdAt);
            joinedEl.textContent = `انضم في: ${date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}`;
        }

        document.getElementById('name').value = user.name || '';
        document.getElementById('email').value = user.email || '';

    } catch (error) {
        console.error('Error loading profile:', error);
        showAlert('فشل في تحميل بيانات الملف الشخصي', 'error');
    }
}

function setupProfileForm() {
    const form = document.getElementById('profileForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const btn = form.querySelector('button[type="submit"]');

        if (!name || !email) {
            showAlert('الرجاء ملء جميع الحقول', 'error');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'جاري الحفظ...';

        try {
            const updatedUser = await authAPI.updateProfile({ name, email });
            
            localStorage.setItem('user', JSON.stringify({
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email
            }));

            document.getElementById('profileName').textContent = updatedUser.name;
            document.getElementById('profileEmail').textContent = updatedUser.email;
            document.getElementById('userName').textContent = updatedUser.name;

            showAlert('تم تحديث الملف الشخصي بنجاح', 'success');
        } catch (error) {
            showAlert(error.message || 'فشل في تحديث الملف الشخصي', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'حفظ التغييرات';
        }
    });
}

function setupPasswordForm() {
    const form = document.getElementById('passwordForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPasswordNew').value;
        const btn = form.querySelector('button[type="submit"]');

        if (!currentPassword || !newPassword || !confirmPassword) {
            showAlert('الرجاء ملء جميع الحقول', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showAlert('كلمات المرور الجديدة غير متطابقة', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showAlert('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'جاري التغيير...';

        try {
            await authAPI.changePassword({
                currentPassword,
                newPassword
            });

            showAlert('تم تغيير كلمة المرور بنجاح', 'success');
            form.reset();
        } catch (error) {
            showAlert(error.message || 'فشل في تغيير كلمة المرور', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'تغيير كلمة المرور';
        }
    });
}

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
