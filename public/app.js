let currentMode = 'login';
let token = localStorage.getItem('token');
let username = localStorage.getItem('username');

// Elements
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const authForm = document.getElementById('auth-form');
const capsuleForm = document.getElementById('capsule-form');
const authTitle = document.querySelector('#auth-form button[type="submit"]');
const authError = document.getElementById('auth-error');
const capsuleMsg = document.getElementById('capsule-msg');
const messagesList = document.getElementById('messages-list');
const charCurrent = document.getElementById('char-current');
const messageInput = document.getElementById('message');

// Initialize
function init() {
    if (token) {
        showApp();
    } else {
        showAuth();
    }

    messageInput.addEventListener('input', () => {
        charCurrent.textContent = messageInput.value.length;
    });

    // Default datetime to 5 mins from now
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('deliver_at').value = now.toISOString().slice(0,16);
}

function switchTab(mode) {
    currentMode = mode;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.tab:nth-child(${mode === 'login' ? 1 : 2})`).classList.add('active');
    authTitle.textContent = mode === 'login' ? 'Login' : 'Register';
    authError.textContent = '';
}

function showApp() {
    authSection.classList.remove('active-section');
    authSection.classList.add('hidden-section');
    appSection.classList.remove('hidden-section');
    appSection.classList.add('active-section');
    document.getElementById('welcome-msg').textContent = `Welcome, ${username || 'Time Traveler'}`;
    fetchMessages();
    
    // Poll messages every 15 seconds to update delivered status
    if(!window.pollingInterval) {
        window.pollingInterval = setInterval(fetchMessages, 15000);
    }
}

function showAuth() {
    appSection.classList.remove('active-section');
    appSection.classList.add('hidden-section');
    authSection.classList.remove('hidden-section');
    authSection.classList.add('active-section');
    if(window.pollingInterval) {
        clearInterval(window.pollingInterval);
        window.pollingInterval = null;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    token = null;
    username = null;
    capsuleForm.reset();
    showAuth();
}

// Format date helper
function formatDate(isoString) {
    if (!isoString) return 'N/A';
    const d = new Date(isoString);
    return d.toLocaleString();
}

// Fetch and render messages
async function fetchMessages() {
    if (!token) return;
    try {
        const res = await fetch('/messages', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }
        
        const data = await res.json();
        
        if (data.length === 0) {
            messagesList.innerHTML = '<p style="text-align:center; opacity:0.6; padding: 1rem 0;">No capsules found. Create your first one!</p>';
            return;
        }
        
        messagesList.innerHTML = data.map(msg => `
            <div class="message-card">
                <div class="msg-header">
                    <span class="msg-email">${escapeHtml(msg.recipient_email)}</span>
                    <span class="msg-status status-${msg.status}">${msg.status}</span>
                </div>
                <div class="msg-body">${escapeHtml(msg.message)}</div>
                <div class="msg-footer">
                    <span>Deliver at: ${formatDate(msg.deliver_at)}</span>
                    ${msg.status === 'delivered' ? `<span>Delivered: ${formatDate(msg.delivered_at)}</span>` : ''}
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error('Failed to fetch messages', err);
    }
}

// Escape HTML utility to prevent XSS
function escapeHtml(unsafe) {
    return (unsafe || "").replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

// Event Listeners
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    authError.style.color = 'var(--text-primary)';
    authError.textContent = 'Processing...';
    
    try {
        const endpoint = currentMode === 'login' ? '/auth/login' : '/auth/register';
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: user, password: pass })
        });
        
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Request failed');
        
        if (currentMode === 'register') {
            authError.style.color = 'var(--success-color)';
            authError.textContent = 'Registration successful! Logging in...';
            // Auto login after register
            const loginRes = await fetch('/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user, password: pass })
            });
            const loginData = await loginRes.json();
            token = loginData.token;
            username = user;
            localStorage.setItem('token', token);
            localStorage.setItem('username', username);
            setTimeout(showApp, 1000);
        } else {
            token = data.token;
            username = user;
            localStorage.setItem('token', token);
            localStorage.setItem('username', username);
            showApp();
        }
    } catch (err) {
        authError.style.color = 'var(--danger-color)';
        authError.textContent = err.message;
    }
});

capsuleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    capsuleMsg.className = 'form-msg';
    capsuleMsg.textContent = 'Sealing capsule...';
    capsuleMsg.style.color = 'var(--text-primary)';
    
    const recipient = document.getElementById('recipient').value;
    const msg = document.getElementById('message').value;
    const deliver_at = document.getElementById('deliver_at').value;
    
    try {
        // Convert datetime-local to ISO UTC
        const dateObj = new Date(deliver_at);
        const res = await fetch('/messages', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                recipient_email: recipient, 
                message: msg, 
                deliver_at: dateObj.toISOString() 
            })
        });
        
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Failed to schedule message');
        
        capsuleMsg.style.color = 'var(--success-color)';
        capsuleMsg.textContent = 'Capsule sealed and scheduled successfully!';
        
        // Reset form partially
        document.getElementById('message').value = '';
        charCurrent.textContent = '0';
        fetchMessages();
        
        setTimeout(() => capsuleMsg.textContent = '', 3000);
    } catch (err) {
        capsuleMsg.style.color = 'var(--danger-color)';
        capsuleMsg.textContent = err.message;
    }
});

init();
