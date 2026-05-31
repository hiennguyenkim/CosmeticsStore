let activeChatCustomerId = null;
let staffChatPollInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('staff-dashboard-page')) {
    initStaffDashboard();
  }
});

async function initStaffDashboard() {
  setupDashboardTabs();
  loadOverviewStats();
  loadStaffOrders();
  loadStaffFeedbacks();
  
  // Start polling conversations when Chat Tab is opened
  setupChatTabTrigger();
}

function setupDashboardTabs() {
  const tabs = document.querySelectorAll('.dashboard-menu-item button');
  const panels = document.querySelectorAll('.dashboard-tab-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(`${target}-panel`).classList.add('active');

      // Stop chat polling if switching away from Chat tab
      if (target !== 'chat') {
        clearInterval(staffChatPollInterval);
        staffChatPollInterval = null;
      } else {
        startChatPolling();
      }
    });
  });
}

function setupChatTabTrigger() {
  const chatForm = document.getElementById('staff-chat-form');
  if (chatForm) {
    chatForm.addEventListener('submit', handleStaffSendMessage);
  }
}

let staffChatSocket = null;

function startChatPolling() {
  loadConversations();
  
  if (!staffChatSocket && typeof io !== 'undefined') {
    staffChatSocket = io();
    staffChatSocket.emit('join_staff_room');
    
    staffChatSocket.on('receive_message', (msg) => {
      loadConversations();
      if (activeChatCustomerId && (msg.senderId === activeChatCustomerId || msg.receiverId === activeChatCustomerId)) {
        loadStaffChatHistory(activeChatCustomerId);
        markConversationsAsRead(activeChatCustomerId);
      } else {
        loadOverviewStats();
      }
    });
  } else if (typeof io === 'undefined' && !staffChatPollInterval) {
    staffChatPollInterval = setInterval(() => {
      loadConversations();
      if (activeChatCustomerId) {
        loadStaffChatHistory(activeChatCustomerId);
      }
    }, 5000);
  }
}

// 1. Load Overview Stats
async function loadOverviewStats() {
  try {
    const ordersRes = await fetch('/api/orders');
    const orders = await ordersRes.json();
    
    const feedbacksRes = await fetch('/api/feedbacks');
    const feedbacks = await feedbacksRes.json();
    
    const chatsRes = await fetch('/api/chat/conversations');
    const chats = await chatsRes.json();

    const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;
    const pendingReviewsCount = feedbacks.filter(f => f.status === 'pending').length;
    const unreadChatsCount = chats.filter(c => c.unreadCount > 0).length;

    document.getElementById('stat-pending-orders').textContent = pendingOrdersCount;
    document.getElementById('stat-pending-reviews').textContent = pendingReviewsCount;
    document.getElementById('stat-unread-chats').textContent = unreadChatsCount;
  } catch (error) {
    console.error('Error loading overview statistics:', error);
  }
}

// 2. Load Staff Orders
async function loadStaffOrders() {
  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();
    
    const container = document.getElementById('staff-orders-table-body');
    if (!container) return;

    if (orders.length === 0) {
      container.innerHTML = '<tr><td colspan="6" style="text-align: center;">Chưa có đơn hàng nào.</td></tr>';
      return;
    }

    container.innerHTML = orders.map(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('vi-VN');
      
      // Build options dropdown for status change (disabled if completed/cancelled)
      const isFinal = order.status === 'completed' || order.status === 'cancelled';
      let statusSelectHtml = '';
      
      if (isFinal) {
        statusSelectHtml = `<span class="status-badge ${order.status}">${order.status}</span>`;
      } else {
        statusSelectHtml = `
          <select style="font-size: 13px; padding: 4px 6px;" onchange="changeOrderStatus('${order._id}', this.value)">
            <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Chờ xác nhận (Pending)</option>
            <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Đang chuẩn bị (Processing)</option>
            <option value="shipping" ${order.status === 'shipping' ? 'selected' : ''}>Đang giao hàng (Shipping)</option>
            <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Đã giao hàng (Completed)</option>
            <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Hủy đơn (Cancelled)</option>
          </select>
        `;
      }

      return `
        <tr>
          <td><strong>${order.orderCode}</strong></td>
          <td>${order.fullname}</td>
          <td>${dateStr}</td>
          <td>${formatPrice(order.totalAmount)}</td>
          <td>${statusSelectHtml}</td>
          <td>
            <button class="btn btn-outline" style="padding: 4px 10px; font-size: 12px;" onclick="viewUserOrderDetails('${order._id}')">Chi tiết</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading orders:', error);
  }
}

async function changeOrderStatus(orderId, newStatus) {
  if (newStatus === 'cancelled') {
    showModal(
      'Hủy đơn hàng',
      `<p>Vui lòng nhập lý do hủy đơn hàng:</p>
       <input type="text" id="staff-cancel-reason" style="width: 100%; margin-top: 10px;" placeholder="Lý do hủy đơn...">`,
      async (modalOverlay) => {
        const reason = modalOverlay.querySelector('#staff-cancel-reason').value.trim() || 'Hủy bởi nhân viên hệ thống';
        executeStatusChange(orderId, newStatus, reason);
      }
    );
  } else {
    executeStatusChange(orderId, newStatus);
  }
}

async function executeStatusChange(orderId, status, cancelReason = '') {
  try {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, cancelReason }),
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast(data.message, 'success');
      loadStaffOrders();
      loadOverviewStats();
    } else {
      showToast(data.message || 'Cập nhật trạng thái thất bại.', 'error');
      loadStaffOrders();
    }
  } catch (error) {
    console.error('Error updating order status:', error);
  }
}

// 3. Load Staff Feedbacks
async function loadStaffFeedbacks() {
  try {
    const res = await fetch('/api/feedbacks');
    const feedbacks = await res.json();

    const container = document.getElementById('staff-feedbacks-table-body');
    if (!container) return;

    if (feedbacks.length === 0) {
      container.innerHTML = '<tr><td colspan="6" style="text-align: center;">Chưa có phản hồi nào.</td></tr>';
      return;
    }

    container.innerHTML = feedbacks.map(fb => {
      const dateStr = new Date(fb.createdAt).toLocaleDateString('vi-VN');
      const starsStr = '⭐'.repeat(fb.rating) + '☆'.repeat(5 - fb.rating);

      let actionButtons = '';
      if (fb.status === 'pending') {
        actionButtons += `<button class="btn btn-primary" style="padding: 4px 8px; font-size: 12px; background-color: var(--success-color);" onclick="approveReview('${fb._id}', 'approved')">Duyệt</button> `;
        actionButtons += `<button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px; border-color: var(--danger-color); color: var(--danger-color);" onclick="approveReview('${fb._id}', 'hidden')">Ẩn</button> `;
      }
      
      actionButtons += `<button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="openStaffReplyModal('${fb._id}', '${fb.content}')">Trả lời</button>`;

      const replySnippet = fb.reply 
        ? `<div style="font-size: 12px; color: var(--primary-color); margin-top: 5px;"><strong>Nhân viên:</strong> ${fb.reply}</div>`
        : '';

      return `
        <tr>
          <td><strong>${fb.productId ? fb.productId.name : 'Sản phẩm đã xóa'}</strong></td>
          <td>${fb.name}</td>
          <td><span style="color: #f6ad55;">${starsStr}</span></td>
          <td>
            <div>${fb.content}</div>
            ${replySnippet}
          </td>
          <td><span class="status-badge ${fb.status}">${fb.status}</span></td>
          <td style="white-space: nowrap;">${actionButtons}</td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading feedbacks:', error);
  }
}

async function approveReview(feedbackId, status) {
  try {
    const res = await fetch(`/api/feedbacks/${feedbackId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Đã cập nhật trạng thái phản hồi sang: ${status}`, 'success');
      loadStaffFeedbacks();
      loadOverviewStats();
    }
  } catch (error) {
    console.error('Error approving review:', error);
  }
}

function openStaffReplyModal(feedbackId, contentSnippet) {
  showModal(
    'Trả lời phản hồi khách hàng',
    `<p style="font-size: 13px; color: var(--text-muted); padding: 8px; background-color: var(--bg-light); border-radius: 4px; margin-bottom: 12px;">"${contentSnippet}"</p>
     <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 5px;">Câu trả lời:</label>
     <textarea id="staff-reply-text" style="width: 100%; height: 100px; resize: none;" placeholder="Nhập câu trả lời..."></textarea>`,
    async (modalOverlay) => {
      const replyText = modalOverlay.querySelector('#staff-reply-text').value.trim();
      if (!replyText) {
        showToast('Nội dung trả lời không được trống.', 'warning');
        return;
      }

      try {
        const res = await fetch(`/api/feedbacks/${feedbackId}/reply`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reply: replyText }),
        });
        if (res.ok) {
          showToast('Đã gửi phản hồi thành công!', 'success');
          loadStaffFeedbacks();
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}

// 4. Support Chat Console
async function loadConversations() {
  try {
    const res = await fetch('/api/chat/conversations');
    const conversations = await res.json();
    
    const container = document.getElementById('chat-conversations-list');
    if (!container) return;

    if (conversations.length === 0) {
      container.innerHTML = '<li style="text-align: center; padding: 20px; color: var(--text-muted);">Không có cuộc hội thoại nào.</li>';
      return;
    }

    container.innerHTML = conversations.map(c => {
      const activeClass = activeChatCustomerId === c.customer._id ? 'active' : '';
      const unreadBadge = c.unreadCount > 0 
        ? `<span class="conversation-unread-badge">${c.unreadCount}</span>` 
        : '';
        
      const dateStr = new Date(c.lastMessage.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

      return `
        <li class="conversation-item ${activeClass}" onclick="selectCustomerChat('${c.customer._id}', '${c.customer.name}')">
          <div class="conversation-details">
            <div class="conversation-name">${c.customer.name}</div>
            <div class="conversation-preview">${c.lastMessage.content}</div>
          </div>
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
            <span style="font-size: 10px; color: var(--text-muted);">${dateStr}</span>
            ${unreadBadge}
          </div>
        </li>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading conversations:', error);
  }
}

function selectCustomerChat(customerId, customerName) {
  activeChatCustomerId = customerId;
  
  // Highlight conversation item
  document.querySelectorAll('.conversation-item').forEach(item => {
    item.classList.remove('active');
  });
  
  // Fetch messages and mark as read
  markConversationsAsRead(customerId);
  loadStaffChatHistory(customerId);
  
  // Update header and form
  document.getElementById('chat-dashboard-customer-name').textContent = `Khách hàng: ${customerName}`;
  document.getElementById('chat-no-selection-box').style.display = 'none';
  document.getElementById('chat-dashboard-chat-box').style.display = 'flex';
}

async function loadStaffChatHistory(customerId) {
  try {
    const res = await fetch(`/api/chat/history/${customerId}`);
    const data = await res.json();
    const messages = data.chatHistory || [];
    
    const container = document.getElementById('chat-dashboard-messages-container');
    if (!container) return;

    const currentUserObj = JSON.parse(localStorage.getItem('currentUser')) || { id: null };

    container.innerHTML = messages.map(msg => {
      const sideClass = msg.senderId === currentUserObj.id || msg.senderId === currentUserObj._id ? 'sent' : 'received';
      const dateStr = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

      return `
        <div class="chat-bubble ${sideClass}">
          <div>${msg.content}</div>
          <span class="chat-timestamp">${dateStr}</span>
        </div>
      `;
    }).join('');
    
    // Auto scroll
    container.scrollTop = container.scrollHeight;
  } catch (error) {
    console.error('Error loading messages:', error);
  }
}

async function markConversationsAsRead(customerId) {
  try {
    await fetch('/api/chat/read', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderId: customerId }),
    });
    loadOverviewStats();
  } catch (error) {
    console.error(error);
  }
}

async function handleStaffSendMessage(e) {
  e.preventDefault();
  const input = document.getElementById('staff-chat-input-text');
  const text = input.value.trim();
  if (!text || !activeChatCustomerId) return;

  try {
    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiverId: activeChatCustomerId, content: text }),
    });
    
    if (res.ok) {
      input.value = '';
      loadStaffChatHistory(activeChatCustomerId);
      loadConversations();
    }
  } catch (error) {
    console.error('Error sending staff reply message:', error);
  }
}
