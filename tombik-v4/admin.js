/**
 * TOMBİK v4.0 - Admin Panel JS
 */

let currentReplyUser = null;

(function () {
    // Tema uygula
    try {
        const settings = JSON.parse(localStorage.getItem('tombik_settings') || '{}');
        if (settings.theme === 'light') document.body.classList.add('light-theme');
    } catch (e) { }

    // Admin verilerini yükle
    loadUsers();
    loadMessages();
    loadVocab();
    loadPhotos();
})();

// ========== Tab Switching ==========
window.switchAdminTab = function (tab) {
    document.querySelectorAll('.admin-tab').forEach((t, i) => {
        const tabs = ['users', 'messages', 'vocabulary', 'photos'];
        t.classList.toggle('active', tabs[i] === tab);
    });
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    const panel = document.getElementById('panel-' + tab);
    if (panel) panel.classList.add('active');
    document.getElementById('userChatSection').style.display = 'none';
    document.getElementById('adminReplySection').style.display = 'none';
};

// ========== Users & Chat History ==========
function loadUsers() {
    const container = document.getElementById('usersList');
    if (!container) return;
    let users = JSON.parse(localStorage.getItem('tombik_users') || '[]');
    if (users.length === 0) {
        container.innerHTML = '<div class="empty-state">Kayıtlı kullanıcı yok.</div>';
        return;
    }
    container.innerHTML = users.map(u => `
        <div class="user-item" onclick="showUserChat('${u.username.replace(/'/g, "\\'")}')">
            <div class="user-avatar">${u.username[0].toUpperCase()}</div>
            <div class="user-info">
                <div class="user-name">${u.username}</div>
                <div class="user-date">Kayıtlı</div>
            </div>
            <span style="color:var(--secondary); cursor:pointer;">Sohbeti Gör</span>
        </div>
    `).join('');
}

window.showUserChat = function (username) {
    const section = document.getElementById('userChatSection');
    const chatContainer = document.getElementById('userChatMessages');
    document.getElementById('userChatTitle').textContent = `💬 ${username} Sohbeti`;
    section.style.display = 'block';

    let userMessages = JSON.parse(localStorage.getItem('tombik_chat_' + username) || '[]');
    if (userMessages.length === 0) {
        chatContainer.innerHTML = '<div class="empty-state">Henüz konuşma yok.</div>';
    } else {
        chatContainer.innerHTML = userMessages.map(m => `
            <div class="admin-chat-msg ${m.type === 'bot' ? 'bot' : 'user'}">
                <span class="acm-sender">${m.type === 'bot' ? '🤖 TOMBİK' : '👤 ' + username}</span>
                <span class="acm-text">${m.text}</span>
            </div>
        `).join('');
    }
    chatContainer.scrollTop = chatContainer.scrollHeight;
};

window.closeUserChat = () => document.getElementById('userChatSection').style.display = 'none';

// ========== Messages (Contact Section) ==========
function loadMessages() {
    const container = document.getElementById('messagesList');
    if (!container) return;
    let conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}');
    const usernames = Object.keys(conversations);
    if (usernames.length === 0) {
        container.innerHTML = '<div class="empty-state">Mesaj yok.</div>';
        return;
    }
    container.innerHTML = usernames.map(user => {
        const msgs = conversations[user];
        const last = msgs[msgs.length - 1];
        const unreadCount = msgs.filter(m => m.from === 'user' && !m.readByAdmin).length;
        return `
            <div class="message-item" onclick="openAdminReply('${user.replace(/'/g, "\\'")}')">
                <div class="msg-header">
                    <span class="msg-user">👤 ${user} ${unreadCount > 0 ? '<span class="unread-badge">' + unreadCount + '</span>' : ''}</span>
                    <span class="msg-date">Tıkla</span>
                </div>
                <div class="msg-text">${last ? last.text : ''}</div>
            </div>
        `;
    }).join('');
}

window.openAdminReply = function (username) {
    currentReplyUser = username;
    document.getElementById('adminReplySection').style.display = 'block';
    document.getElementById('adminReplyTitle').textContent = `💬 ${username} ile Mesajlaş`;

    let conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}');
    if (conversations[username]) {
        conversations[username] = conversations[username].map(m => { if (m.from === 'user') m.readByAdmin = true; return m; });
        localStorage.setItem('tombik_contact_conversations', JSON.stringify(conversations));
    }
    renderReplyChat(username);
    loadMessages();
};

function renderReplyChat(username) {
    const container = document.getElementById('adminReplyChat');
    let conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}');
    const msgs = conversations[username] || [];
    container.innerHTML = msgs.map(m => `
        <div class="admin-chat-msg ${m.from === 'admin' ? 'admin' : 'user'}">
            <span class="acm-sender">${m.from === 'admin' ? '🛡️ Admin' : '👤 ' + username}</span>
            <span class="acm-text">${m.text}</span>
        </div>
    `).join('');
    container.scrollTop = container.scrollHeight;
}

window.sendAdminReply = function () {
    const input = document.getElementById('adminReplyInput');
    const text = input.value.trim();
    if (!text || !currentReplyUser) return;
    let conversations = JSON.parse(localStorage.getItem('tombik_contact_conversations') || '{}');
    if (!conversations[currentReplyUser]) conversations[currentReplyUser] = [];
    conversations[currentReplyUser].push({ from: 'admin', text: text, date: new Date().toISOString(), readByUser: false });
    localStorage.setItem('tombik_contact_conversations', JSON.stringify(conversations));
    input.value = '';
    renderReplyChat(currentReplyUser);
};

window.closeAdminReply = () => { document.getElementById('adminReplySection').style.display = 'none'; currentReplyUser = null; };

// ========== Vocabulary / Photos (Simplified CRUD) ==========
function loadVocab() {
    const list = document.getElementById('vocabList');
    if (!list) return;
    let vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]');
    list.innerHTML = vocab.map((v, i) => `<div class="list-item"><span><b>${v.trigger}</b>: ${v.response}</span><button class="delete-btn" onclick="deleteVocab(${i})">✕</button></div>`).join('');
}

window.addVocabulary = function () {
    const t = document.getElementById('vocabTrigger').value;
    const r = document.getElementById('vocabResponse').value;
    if (!t || !r) return;
    let vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]');
    vocab.push({ trigger: t, response: r });
    localStorage.setItem('tombik_vocabulary', JSON.stringify(vocab));
    loadVocab();
};

window.deleteVocab = (i) => {
    let vocab = JSON.parse(localStorage.getItem('tombik_vocabulary') || '[]');
    vocab.splice(i, 1);
    localStorage.setItem('tombik_vocabulary', JSON.stringify(vocab));
    loadVocab();
};

function loadPhotos() {
    const list = document.getElementById('photosList');
    if (!list) return;
    let photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]');
    list.innerHTML = photos.map((p, i) => `<div class="list-item"><img src="${p.data}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;"> <span>${p.name}</span><button class="delete-btn" onclick="deletePhoto(${i})">✕</button></div>`).join('');
}

window.addPhoto = function () {
    const n = document.getElementById('photoName').value;
    const u = document.getElementById('photoUrl').value;
    if (!n || !u) return;
    let photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]');
    photos.push({ name: n.toLowerCase(), data: u });
    localStorage.setItem('tombik_photos', JSON.stringify(photos));
    loadPhotos();
};

window.deletePhoto = (i) => {
    let photos = JSON.parse(localStorage.getItem('tombik_photos') || '[]');
    photos.splice(i, 1);
    localStorage.setItem('tombik_photos', JSON.stringify(photos));
    loadPhotos();
};
