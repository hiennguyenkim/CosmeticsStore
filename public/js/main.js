// --- 1. HÀM XỬ LÝ THÊM VÀO GIỎ HÀNG ---
function addToCart(name, price) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart.push({ name, price });
    localStorage.setItem('cart', JSON.stringify(cart));
    showToast(name + " đã được thêm vào giỏ hàng!", "success");
    updateCartCount();
}

// --- 2. CẬP NHẬT SỐ LƯỢNG TRÊN ICON GIỎ HÀNG ---
function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const countElement = document.getElementById("cart-count");
    if (countElement) {
        countElement.innerText = cart.length;
    }
}

// --- 3. HIỂN THỊ DỮ LIỆU Ở TRANG GIO-HANG.HTML ---
async function displayCart() {
    const container = document.getElementById("cart-items");
    const totalElement = document.getElementById("total-price");
    
    if (!container) return; // Chỉ chạy nếu đang ở trang giỏ hàng

    const user = localStorage.getItem('currentUser');
    if (!user) {
        container.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 30px; color: #888;">Vui lòng đăng nhập để xem giỏ hàng.</td></tr>`;
        totalElement.innerText = "Tổng cộng: 0đ";
        return;
    }

    try {
        const res = await fetch('/api/cart');
        const data = await res.json();
        if (data.success && data.cart) {
            const items = data.cart.items;
            if (items.length === 0) {
                container.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 30px; color: #888;">Giỏ hàng của bạn đang trống!</td></tr>`;
                totalElement.innerText = "Tổng cộng: 0đ";
                return;
            }

            container.innerHTML = "";
            let grandTotal = 0;

            items.forEach((item) => {
                grandTotal += item.subtotal;
                container.innerHTML += `
                    <tr>
                        <td style="display: flex; align-items: center; gap: 12px;">
                            <img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;">
                            <span style="font-weight: 600;">${item.name}</span>
                        </td>
                        <td>${item.price.toLocaleString('vi-VN')}đ</td>
                        <td>
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <button onclick="changeQty('${item.productId}', ${item.quantity - 1})" style="padding: 2px 6px; cursor: pointer;">-</button>
                                <span style="font-weight: bold; min-width: 20px; text-align: center;">${item.quantity}</span>
                                <button onclick="changeQty('${item.productId}', ${item.quantity + 1})" style="padding: 2px 6px; cursor: pointer;">+</button>
                            </div>
                        </td>
                        <td style="font-weight: bold; color: #e63946;">
                            ${item.subtotal.toLocaleString('vi-VN')}đ
                            <button onclick="removeItem('${item.productId}')" style="margin-left: 15px; padding: 4px 8px; background: #c62828; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px;">Xóa</button>
                        </td>
                    </tr>
                `;
            });

            totalElement.innerText = "Tổng cộng: " + grandTotal.toLocaleString('vi-VN') + "đ";
        }
    } catch (err) {
        console.error("Lỗi nạp giỏ hàng:", err);
        container.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 30px; color: red;">Không thể tải giỏ hàng!</td></tr>`;
    }
}

// --- 4. HÀM CẬP NHẬT SỐ LƯỢNG ---
async function changeQty(productId, newQty) {
    if (newQty < 1) {
        removeItem(productId);
        return;
    }

    try {
        const res = await fetch('/api/cart/update', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, quantity: newQty })
        });
        const data = await res.json();
        if (data.success) {
            displayCart();
            syncCartCountWithServer();
        } else {
            showToast(data.message, "error");
        }
    } catch (err) {
        showToast("Lỗi kết nối kho!", "error");
    }
}

// --- 5. HÀM XÓA SẢN PHẨM KHỎI GIỎ HÀNG ---
async function removeItem(productId) {
    try {
        const res = await fetch(`/api/cart/remove/${productId}`, {
            method: 'DELETE'
        });
        const data = await res.json();
        if (data.success) {
            showToast("Đã xóa sản phẩm khỏi giỏ hàng!", "success");
            displayCart();
            syncCartCountWithServer();
        } else {
            showToast(data.message, "error");
        }
    } catch (err) {
        showToast("Lỗi kết nối máy chủ!", "error");
    }
}

// Tự động chạy khi tải trang
window.onload = () => {
    updateCartCount();
    displayCart();
};

// ==========================================================================
// TOAST NOTIFICATION SYSTEM LOGIC
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
    // Create toast container if not exists
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }
    
    // Check for pending toast on page load (cross-page redirects)
    const pendingToast = sessionStorage.getItem("pending_toast");
    if (pendingToast) {
        const { message, type } = JSON.parse(pendingToast);
        sessionStorage.removeItem("pending_toast");
        showToast(message, type);
    }
});

function showToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast-box toast-${type}`;
    
    let icon = "ℹ️";
    if (type === "success") icon = "🌿";
    if (type === "error") icon = "⚠️";
    if (type === "warning") icon = "🔔";

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-msg">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    // Auto-remove toast after 5 seconds
    setTimeout(() => {
        toast.classList.add("toast-leave");
        toast.addEventListener("transitionend", () => toast.remove());
    }, 5000);
}

// Function to trigger a toast after page redirection
function showToastOnNextPage(message, type = "info") {
    sessionStorage.setItem("pending_toast", JSON.stringify({ message, type }));
}

function goToCheckout() {

    const cart = JSON.parse(localStorage.getItem('cart')) || [];

    if(cart.length === 0){

        showToast("Giỏ hàng đang trống!", "warning");

        return;
    }

    window.location.href = "thanh-toan.html";
}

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

    let dashboardLink = '/user-dashboard.html';
    let roleText = '🌿 ';
    if (user.role === 'admin') {
        dashboardLink = '/admin-dashboard.html';
        roleText = '👑 ';
    } else if (user.role === 'staff') {
        dashboardLink = '/staff-dashboard.html';
        roleText = '🎧 ';
    }

    btnContainer.innerHTML = `
        <span style="font-weight: bold; margin-right: 12px; color: #1b5e20; cursor: pointer; display: flex; align-items: center; gap: 4px;" onclick="window.location.href='${dashboardLink}'">
            ${roleText}${user.name}
        </span>
        <button onclick="handleGlobalLogout()" style="background: none; border: 1px solid #c62828; color: #c62828; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: bold; transition: all 0.2s;">Đăng xuất</button>
        <div class="cart-icon" onclick="window.location.href='/gio-hang.html'" style="margin-left: 12px; cursor: pointer; position: relative;"> 
            🛒 <span id="cart-count">${cartCount}</span>
        </div>
    `;
    
    // Sync cart count with backend Cart API
    syncCartCountWithServer();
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
            window.location.href = '/index.html';
        }
    } catch (err) {
        console.error("Lỗi đăng xuất:", err);
    }
}

// Chạy kiểm tra phiên đăng nhập khi tải trang
document.addEventListener("DOMContentLoaded", () => {
    if (!window.location.pathname.includes('-dashboard.html')) {
        checkSessionAndSyncHeader();
    }
});

// Thêm sản phẩm vào giỏ hàng qua API Backend
async function addProductToCart(productId, productName) {
    const user = localStorage.getItem('currentUser');
    if (!user) {
        showToast("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!", "warning");
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 1500);
        return;
    }

    try {
        const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, quantity: 1 })
        });
        const data = await res.json();
        if (data.success) {
            showToast(`${productName} đã được thêm vào giỏ hàng thành công!`, "success");
            syncCartCountWithServer();
        } else {
            showToast(data.message, "error");
        }
    } catch (err) {
        showToast("Lỗi kết nối máy chủ!", "error");
    }
}