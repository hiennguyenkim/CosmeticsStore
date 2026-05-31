// ==========================================================================
// SESSION CHECK & HEADER DYNAMIC INTEGRATION
// ==========================================================================
let globalUser = null;

async function checkSessionAndSyncHeader() {
    try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.success && data.user) {
            globalUser = data.user;
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            updateHeaderUI(data.user);
        } else {
            localStorage.removeItem('currentUser');
            updateHeaderUI(null);
        }
    } catch (e) {
        console.error("Lỗi đồng bộ session:", e);
    }
}

function updateHeaderUI(user) {
    const btnContainer = document.querySelector('.login-header-btn');
    if (!btnContainer) return;

    const cartCountElement = document.getElementById('cart-count');
    const cartCount = cartCountElement ? cartCountElement.innerText : '0';

    if (user) {
        let dashboardLink = '/user-dashboard';
        let roleText = '🌿 ';
        if (user.role === 'admin') {
            dashboardLink = '/admin-dashboard';
            roleText = '👑 ';
        } else if (user.role === 'staff') {
            dashboardLink = '/staff-dashboard';
            roleText = '🎧 ';
        }

        btnContainer.innerHTML = `
            <span style="font-weight: bold; margin-right: 12px; color: var(--primary-dark); cursor: pointer; display: flex; align-items: center; gap: 4px;" onclick="window.location.href='${dashboardLink}'">
                ${roleText}${user.name}
            </span>
            <button onclick="handleGlobalLogout()" style="background: none; border: 1px solid #c62828; color: #c62828; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: bold; transition: all 0.2s;">Đăng xuất</button>
            <div class="cart-icon" onclick="window.location.href='/cart'" style="margin-left: 12px; cursor: pointer; position: relative;"> 
                🛒 <span id="cart-count">${cartCount}</span>
            </div>
        `;
        syncCartCountWithServer();
    } else {
        btnContainer.innerHTML = `
            <a href="/login" class="signin">Đăng nhập</a>
            <div class="cart-icon" onclick="window.location.href='/cart'" style="margin-left: 12px; cursor: pointer; position: relative;"> 
                🛒 <span id="cart-count">${cartCount}</span>
            </div>
        `;
    }
}

async function syncCartCountWithServer() {
    try {
        const res = await fetch('/api/cart');
        const data = await res.json();
        if (data.success && data.cart) {
            const count = data.cart.items.reduce((total, item) => total + item.quantity, 0);
            const countElement = document.getElementById("cart-count");
            if (countElement) {
                countElement.innerText = count;
            }
        }
    } catch (e) {
        console.error("Lỗi đồng bộ giỏ hàng:", e);
    }
}

async function handleGlobalLogout() {
    try {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
            localStorage.removeItem('currentUser');
            showToastOnNextPage("Đăng xuất thành công!", "success");
            window.location.href = '/';
        }
    } catch (err) {
        console.error("Lỗi đăng xuất:", err);
    }
}

// Helper to trigger a toast after page redirection
function showToastOnNextPage(message, type = "info") {
    sessionStorage.setItem("pending_toast", JSON.stringify({ message, type }));
}

document.addEventListener("DOMContentLoaded", () => {
    // Check pending toasts
    const pendingToast = sessionStorage.getItem("pending_toast");
    if (pendingToast) {
        const { message, type } = JSON.parse(pendingToast);
        sessionStorage.removeItem("pending_toast");
        if (typeof showToast === 'function') {
            showToast(message, type);
        }
    }

    // Sync session on load
    if (!window.location.pathname.includes('-dashboard.html')) {
        checkSessionAndSyncHeader();
    }
});

// Helper for formatting prices globally
function formatPrice(amount) {
    if (!amount) return '0đ';
    return amount.toLocaleString('vi-VN') + 'đ';
}

async function buyNowIndex(event, productId) {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
        setTimeout(() => { window.location.href = '/login.html'; }, 1000);
        return;
    }
    try {
        const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, quantity: 1 }),
        });
        if (res.ok) {
            window.location.href = '/checkout.html';
        }
    } catch (e) { console.error(e); }
}
