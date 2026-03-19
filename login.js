document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
});

document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    const msg = document.getElementById('login-message');
    
    // Simulate authentication logic (only admin/password123 works)
    const success = (user === 'admin' && pass === 'password123');
    
    // Create forensic log object
    const alertData = {
        timestamp: new Date().toISOString(),
        username: user,
        success: success,
        ip: '192.168.' + Math.floor(Math.random() * 255) + '.' + Math.floor(Math.random() * 255),
        type: success ? 'info' : 'critical',
        desc: success ? 'Successful login to Corporate Intranet' : `Failed login attempt for user: ${user}`,
        action: success ? 'Logged' : 'Account Flagged'
    };
    
    // Save to localStorage so the Forensic Dashboard can read it
    let logs = JSON.parse(localStorage.getItem('cfi_logs') || '[]');
    logs.push(alertData);
    localStorage.setItem('cfi_logs', JSON.stringify(logs));
    
    // Show user feedback
    msg.classList.remove('hidden');
    if(success) {
        msg.innerText = "Login Successful. Welcome.";
        msg.className = "text-success";
    } else {
        msg.innerHTML = "Invalid credentials.<br><small style='color: var(--text-secondary);'>Attempt logged by CFI System.</small>";
        msg.className = "text-danger";
    }
    
    // Clear password
    document.getElementById('password').value = '';
});
