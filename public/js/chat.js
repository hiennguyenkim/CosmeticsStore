let activeStaffId = null;
let chatPollInterval = null;
let isChatOpen = false;

// Initialize the customer-side floating chat widget
function initChatWidget() {
  // Create chat widget HTML structure dynamically if it doesn't exist
  if (document.getElementById('chat-widget')) return;

  const widget = document.createElement('div');
  widget.id = 'chat-widget';
  widget.className = 'chat-widget-container';
  widget.innerHTML = `
    <button class="chat-trigger-btn" id="chat-trigger-btn">
      💬
      <span class="chat-unread-badge" id="chat-unread-badge" style="display: none;">0</span>
    </button>
    
    <div class="chat-popup" id="chat-popup">
      <div class="chat-header">
        <h3 id="chat-staff-name">Hỗ trợ Lá Xanh</h3>
        <button id="chat-close-btn" style="color: white; font-size: 20px;">&times;</button>
      </div>
      <div class="chat-body" id="chat-body-messages">
        <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 13px;">
          Đang kết nối với nhân viên tư vấn...
        </div>
      </div>
      <form class="chat-footer" id="chat-form-widget">
        <input type="text" class="chat-input" id="chat-input-text" placeholder="Nhập tin nhắn..." autocomplete="off">
        <button type="submit" class="chat-send-btn">✈</button>
      </form>
    </div>
  `;

  document.body.appendChild(widget);

  setupChatListeners();
  fetchStaffAndStart();
}

function setupChatListeners() {
  const triggerBtn = document.getElementById('chat-trigger-btn');
  const closeBtn = document.getElementById('chat-close-btn');
  const popup = document.getElementById('chat-popup');
  const form = document.getElementById('chat-form-widget');

  triggerBtn.addEventListener('click', () => {
    isChatOpen = !isChatOpen;
    popup.classList.toggle('show', isChatOpen);
    if (isChatOpen) {
      document.getElementById('chat-unread-badge').style.display = 'none';
      markChatMessagesAsRead();
      fetchChatHistory();
      scrollToBottom();
    }
  });

  closeBtn.addEventListener('click', () => {
    isChatOpen = false;
    popup.classList.remove('show');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input-text');
    const text = input.value.trim();
    if (!text || !activeStaffId) return;

    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: activeStaffId, content: text }),
      });
      
      if (res.ok) {
        input.value = '';
        fetchChatHistory();
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  });
}

async function fetchStaffAndStart() {
  try {
    const res = await fetch('/api/chat/staff-list');
    const staffList = await res.json();
    
    if (res.ok && staffList.length > 0) {
      // Pick the first available staff or admin
      const activeStaff = staffList[0];
      activeStaffId = activeStaff._id;
      document.getElementById('chat-staff-name').textContent = `Hỗ trợ: ${activeStaff.name}`;
      
      // Start 5-second polling loop
      chatPollInterval = setInterval(() => {
        if (isChatOpen) {
          fetchChatHistory();
        } else {
          checkUnreadMessages();
        }
      }, 5000);

      // Initial check
      checkUnreadMessages();
    } else {
      document.getElementById('chat-body-messages').innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 13px;">
          Hiện tại không có nhân viên trực tuyến. Vui lòng liên hệ lại sau!
        </div>
      `;
    }
  } catch (error) {
    console.error('Error fetching staff list:', error);
  }
}

async function fetchChatHistory() {
  if (!activeStaffId) return;

  try {
    const res = await fetch(`/api/chat/messages?with=${activeStaffId}`);
    if (res.ok) {
      const messages = await res.json();
      renderChatHistory(messages);
    }
  } catch (error) {
    console.error('Error loading chat history:', error);
  }
}

function renderChatHistory(messages) {
  const container = document.getElementById('chat-body-messages');
  if (!container) return;

  if (messages.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-muted); font-size: 13px;">
        Chào bạn! Lá Xanh Cosmetics có thể giúp gì cho bạn hôm nay?
      </div>
    `;
    return;
  }

  const scrollAtBottom = container.scrollHeight - container.scrollTop === container.clientHeight;

  container.innerHTML = messages.map(msg => {
    const sideClass = msg.senderId === currentUser.id ? 'sent' : 'received';
    const dateStr = new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    return `
      <div class="chat-bubble ${sideClass}">
        <div>${msg.content}</div>
        <span class="chat-timestamp">${dateStr}</span>
      </div>
    `;
  }).join('');

  if (scrollAtBottom || isChatOpen) {
    scrollToBottom();
  }
}

async function checkUnreadMessages() {
  if (!activeStaffId) return;
  try {
    const res = await fetch(`/api/chat/messages?with=${activeStaffId}`);
    if (res.ok) {
      const messages = await res.json();
      const unread = messages.filter(m => m.senderId === activeStaffId && !m.isRead).length;
      
      const badge = document.getElementById('chat-unread-badge');
      if (badge) {
        if (unread > 0) {
          badge.textContent = unread;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }
    }
  } catch (error) {
    console.error('Error checking unread messages:', error);
  }
}

async function markChatMessagesAsRead() {
  if (!activeStaffId) return;
  try {
    await fetch('/api/chat/read', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderId: activeStaffId }),
    });
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
}

function scrollToBottom() {
  const container = document.getElementById('chat-body-messages');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
}
