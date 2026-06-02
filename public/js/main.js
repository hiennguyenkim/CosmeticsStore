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
    const authSection = document.getElementById('auth-section');

    const cartCountElement = document.getElementById('cart-count') || document.querySelector('.cart-badge');
    const cartCount = cartCountElement ? cartCountElement.innerText : '0';

    if (btnContainer) {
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
        } else {
            btnContainer.innerHTML = `
                <a href="/login" class="signin">Đăng nhập</a>
                <div class="cart-icon" onclick="window.location.href='/cart'" style="margin-left: 12px; cursor: pointer; position: relative;"> 
                    🛒 <span id="cart-count">${cartCount}</span>
                </div>
            `;
        }
    }

    if (authSection) {
        if (user) {
            let dashboardLink = '/user-dashboard';
            if (user.role === 'admin') dashboardLink = '/admin-dashboard';
            else if (user.role === 'staff') dashboardLink = '/staff-dashboard';

            authSection.innerHTML = `
                <span class="user-greeting" style="font-weight: 600; margin-right: 15px; color: var(--primary-color); cursor: pointer;" onclick="window.location.href='${dashboardLink}'">
                    Chào, ${user.name}
                </span>
                <button onclick="handleGlobalLogout()" class="btn btn-outline" style="padding: 6px 12px; font-size: 13px; font-weight: bold; border-radius: 6px; cursor: pointer; border: 1px solid var(--muted); background: white; color: var(--ink);">Đăng xuất</button>
            `;
        } else {
            authSection.innerHTML = `
                <a href="/login" class="nav-btn" style="font-weight: 600;">Đăng nhập</a>
            `;
        }
    }
    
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
            
            const badgeElement = document.querySelector('.cart-badge');
            if (badgeElement) {
                badgeElement.innerText = count;
                badgeElement.style.display = count > 0 ? 'inline-block' : 'none';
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

    // Wire up header search forms
    const searchForms = document.querySelectorAll('.search-box');
    searchForms.forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = form.querySelector('input[type="search"]') || form.querySelector('input[type="text"]');
            if (input) {
                const query = input.value.trim();
                window.location.href = `/products?search=${encodeURIComponent(query)}`;
            }
        });
    });

    // Wire up Fanpage like/follow buttons
    const fanpageBtns = document.querySelectorAll('.fanpage button');
    fanpageBtns.forEach(btn => {
        const fanpageDiv = btn.closest('.fanpage');
        const countP = fanpageDiv ? fanpageDiv.querySelector('p') : null;
        const originalText = btn.innerText.trim();
        
        // Retrieve persistent state
        const isActionDone = localStorage.getItem('fanpage_action_done') === 'true';
        
        const updateUI = (active) => {
            if (active) {
                btn.innerHTML = (originalText === 'Thích trang' || originalText === 'Thích') ? '✓ Đã thích' : '✓ Đã theo dõi';
                btn.style.background = '#125834';
                btn.style.color = '#fff';
                btn.style.border = 'none';
                if (countP) {
                    countP.innerText = (originalText === 'Thích trang' || originalText === 'Thích') ? '150.001 lượt thích' : '150.001 lượt theo dõi';
                }
            } else {
                btn.innerHTML = originalText;
                btn.style.background = '';
                btn.style.color = '';
                btn.style.border = '';
                if (countP) {
                    countP.innerText = (originalText === 'Thích trang' || originalText === 'Thích') ? '150K lượt thích' : '150K lượt theo dõi';
                }
            }
        };

        // Initialize state on page load
        if (isActionDone) {
            updateUI(true);
        }

        btn.addEventListener('click', () => {
            const currentState = localStorage.getItem('fanpage_action_done') === 'true';
            const newState = !currentState;
            localStorage.setItem('fanpage_action_done', newState ? 'true' : 'false');
            
            updateUI(newState);
            
            if (newState) {
                if (typeof showToast === 'function') {
                    showToast(
                        (originalText === 'Thích trang' || originalText === 'Thích') 
                            ? 'Cảm ơn bạn đã thích trang Fanpage của chúng tôi! 💚' 
                            : 'Cảm ơn bạn đã theo dõi Fanpage của chúng tôi! 💚', 
                        'success'
                    );
                }
            } else {
                if (typeof showToast === 'function') {
                    showToast('Đã bỏ thích/theo dõi Fanpage.', 'info');
                }
            }
        });
    });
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

// Alias for pages that use updateCartCount()
function updateCartCount() {
    syncCartCountWithServer();
}

function flyToCart(event, imgSrc) {
    if (!event || !event.target) return;
    const target = event.target;
    const cartIcon = document.querySelector('.cart-icon') || document.querySelector('.nav-btn');
    if (!cartIcon || !imgSrc) return;

    const rect = target.getBoundingClientRect();
    const cartRect = cartIcon.getBoundingClientRect();

    const img = document.createElement('img');
    img.src = imgSrc;
    img.style.position = 'fixed';
    img.style.top = rect.top + 'px';
    img.style.left = rect.left + 'px';
    img.style.width = '40px';
    img.style.height = '40px';
    img.style.borderRadius = '50%';
    img.style.objectFit = 'cover';
    img.style.zIndex = '99999';
    img.style.transition = 'all 0.8s cubic-bezier(0.2, 1, 0.3, 1)';
    document.body.appendChild(img);

    setTimeout(() => {
        img.style.top = cartRect.top + 10 + 'px';
        img.style.left = cartRect.left + 10 + 'px';
        img.style.width = '20px';
        img.style.height = '20px';
        img.style.opacity = '0.5';
    }, 10);

    setTimeout(() => {
        img.remove();
        cartIcon.style.transform = 'scale(1.2)';
        setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
    }, 800);
}

async function quickAddToCart(event, productId, imgSrc) {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
        setTimeout(() => { window.location.href = '/login.html'; }, 1500);
        return;
    }
    
    let btn = null;
    let originalText = '';
    if (event && event.target) {
        btn = event.target;
        originalText = btn.innerText;
        btn.innerHTML = 'Đang thêm...';
        btn.disabled = true;
    }

    try {
        const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, quantity: 1 }),
        });
        const data = await res.json();
        
        if (res.ok && data.success) {
            if (event && imgSrc) flyToCart(event, imgSrc);
            showToast('Đã thêm sản phẩm vào giỏ hàng!', 'success');
            syncCartCountWithServer();
        } else {
            showToast(data.message || 'Không thể thêm sản phẩm.', 'error');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showToast('Lỗi kết nối máy chủ.', 'error');
    } finally {
        if (btn) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
}

// Fallback legacy handler
async function addProductToCart(productId, productName) {
    await quickAddToCart(null, productId, null);
}
