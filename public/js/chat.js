let chatPollInterval = null;
let isChatOpen = false;

// Initialize the customer-side floating chat widget
function initChatWidget() {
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
          Đang kết nối...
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
  startChatSession();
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
      fetchChatHistory();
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
    if (!text) return;

    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text }),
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

let chatSocket = null;

function startChatSession() {
  const currentUserObj = JSON.parse(localStorage.getItem('currentUser'));
  if (!currentUserObj) return;

  // Lấy tin nhắn lần đầu
  checkUnreadMessages();

  // Khởi tạo Socket.IO
  if (typeof io !== 'undefined') {
    chatSocket = io();
    chatSocket.emit('join_room', currentUserObj.id || currentUserObj._id);

    chatSocket.on('receive_message', (msg) => {
      if (isChatOpen) {
        fetchChatHistory();
      } else {
        checkUnreadMessages();
        // Optional: show a small toast for new message
        showToast('Bạn có tin nhắn mới', 'info');
      }
    });
  } else {
    // Fallback to polling if socket.io script failed to load
    chatPollInterval = setInterval(() => {
      if (isChatOpen) {
        fetchChatHistory();
      } else {
        checkUnreadMessages();
      }
    }, 5000);
  }
}

async function fetchChatHistory() {
  try {
    const res = await fetch('/api/chat/history');
    if (res.ok) {
      const data = await res.json();
      renderChatHistory(data.chatHistory || []);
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

  const scrollAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 10;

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

  if (scrollAtBottom || isChatOpen) {
    scrollToBottom();
  }
}

async function checkUnreadMessages() {
  try {
    const res = await fetch('/api/chat/history');
    if (res.ok) {
      const data = await res.json();
      const currentUserObj = JSON.parse(localStorage.getItem('currentUser')) || { id: null };
      const currentUserId = currentUserObj.id || currentUserObj._id;
      
      const unread = (data.chatHistory || []).filter(m => m.receiverId === currentUserId && !m.isRead).length;
      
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

function scrollToBottom() {
  const container = document.getElementById('chat-body-messages');
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
}
