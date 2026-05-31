document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const forgotForm = document.getElementById('forgot-form');

  // 1. Handle Login form submit
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (res.ok) {
          showToast('Đăng nhập thành công!', 'success');
          setTimeout(() => {
            if (data.user.role === 'admin') {
              window.location.href = '/admin-dashboard';
            } else if (data.user.role === 'staff') {
              window.location.href = '/staff-dashboard';
            } else {
              window.location.href = '/';
            }
          }, 1000);
        } else {
          showToast(data.message || 'Sai tài khoản hoặc mật khẩu.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Lỗi kết nối máy chủ.', 'error');
      }
    });
  }

  // 2. Handle Register form submit
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const phone = document.getElementById('phone').value;
      const address = document.getElementById('address').value;

      if (!/^0\d{8,10}$/.test(phone)) {
        showToast('Số điện thoại phải từ 9 đến 11 số và bắt đầu bằng số 0.', 'warning');
        return;
      }

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone, address }),
        });
        const data = await res.json();

        if (res.ok) {
          showToast('Đăng ký tài khoản thành công!', 'success');
          setTimeout(() => {
            window.location.href = '/';
          }, 1000);
        } else {
          showToast(data.message || 'Đăng ký thất bại.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Lỗi kết nối máy chủ.', 'error');
      }
    });
  }

  // 3. Handle Forgot Password form submit
  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;

      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();

        if (res.ok) {
          // Dev mode: Display the reset token directly to the user
          showModal(
            'Khôi phục mật khẩu (Dev Mode)',
            `<p>Yêu cầu thành công! Dưới đây là mã thông báo khôi phục (Reset Token):</p>
             <textarea style="width: 100%; height: 80px; margin-top: 10px; font-family: monospace; font-size: 12px; padding: 10px; border-radius: 4px;" readonly>${data.resetToken}</textarea>
             <p style="margin-top: 10px; font-size: 13px; color: var(--text-muted);">Trong môi trường production, mã này sẽ được gửi qua email của khách hàng.</p>`
          );
        } else {
          showToast(data.message || 'Yêu cầu thất bại.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Lỗi kết nối máy chủ.', 'error');
      }
    });
  }
});
