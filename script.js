document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();

    // =============== SPA NAVIGATION ===============
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            viewSections.forEach(sec => {
                sec.classList.remove('active');
                sec.classList.add('hidden');
            });

            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            if(targetId) {
                const targetSec = document.getElementById(targetId);
                targetSec.classList.remove('hidden');
                void targetSec.offsetWidth;
                targetSec.classList.add('active');
            }
        });
    });

    // =============== TOAST NOTIFICATIONS ===============
    window.showToast = function(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'info';
        if (type === 'success') icon = 'check-circle';
        if (type === 'danger') icon = 'alert-triangle';
        if (type === 'warning') icon = 'alert-circle';

        toast.innerHTML = `<i data-lucide="${icon}"></i><span>${message}</span>`;
        container.appendChild(toast);
        lucide.createIcons({root: toast});

        setTimeout(() => {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 400); 
        }, 4000);
    }

    // =============== INTERACTIVE ACTIONS ===============
    document.getElementById('btn-export').addEventListener('click', () => {
        showToast("Generating PDF report...", "info");
        
        const logs = JSON.parse(localStorage.getItem('cfi_logs') || '[]');
        if (logs.length === 0) {
            showToast("No data to export.", "warning");
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(18);
        doc.setTextColor(47, 129, 247); // Primary Blue
        doc.text("CYBER FORENSICS INCIDENT SUMMARY", 14, 22);
        
        // Summary Block
        const totalLogs = logs.length;
        const failedLogs = logs.filter(l => !l.success).length;
        const criticalLogs = logs.filter(l => l.type === 'critical').length;
        const generatedTime = new Date().toLocaleString();

        doc.setFontSize(11);
        doc.setTextColor(50, 50, 50);
        doc.text(`Report Generated: ${generatedTime}`, 14, 32);
        doc.text(`Total Tracked Events: ${totalLogs}`, 14, 38);
        doc.setTextColor(failedLogs > 0 ? 248 : 50, failedLogs > 0 ? 81 : 50, failedLogs > 0 ? 73 : 50); // Red if fails
        doc.text(`Total Failed Authentication Attempts: ${failedLogs}`, 14, 44);
        doc.setTextColor(criticalLogs > 0 ? 248 : 50, criticalLogs > 0 ? 81 : 50, criticalLogs > 0 ? 73 : 50);
        doc.text(`Critical Alerts Flagged: ${criticalLogs}`, 14, 50);

        // Build Table
        const tableBody = logs.map(log => [
            new Date(log.timestamp).toLocaleTimeString(), 
            log.username || 'System', 
            log.success ? 'Success' : 'Failed', 
            log.ip, 
            log.type.toUpperCase(), 
            log.action
        ]);

        doc.autoTable({
            startY: 60,
            head: [['Time', 'User', 'Status', 'IP Address', 'Severity', 'Action Taken']],
            body: tableBody,
            headStyles: { fillColor: [22, 27, 34] }, // Dark panel bg match
            alternateRowStyles: { fillColor: [245, 245, 245] },
            margin: { top: 60 }
        });
        
        doc.save("cfi_forensic_report.pdf");
        showToast("PDF report downloaded.", "success");
    });

    const lockdownBtn = document.getElementById('btn-lockdown');
    let isLockdown = false;
    lockdownBtn.addEventListener('click', () => {
        isLockdown = !isLockdown;
        if(isLockdown) {
            document.body.classList.add('lockdown');
            lockdownBtn.innerHTML = '<i data-lucide="unlock"></i> Override Lock';
            lockdownBtn.classList.remove('danger');
            lockdownBtn.classList.add('outline');
            document.getElementById('global-status-dot').className = 'status-indicator danger';
            document.getElementById('global-status-text').innerText = 'System: CRITICAL LOCKDOWN';
            showToast("RED ALERT: System Lockdown Initiated!", "danger");
        } else {
            document.body.classList.remove('lockdown');
            lockdownBtn.innerHTML = '<i data-lucide="lock"></i> Lockdown';
            lockdownBtn.classList.add('danger');
            lockdownBtn.classList.remove('outline');
            document.getElementById('global-status-dot').className = 'status-indicator warning';
            document.getElementById('global-status-text').innerText = 'System: Elevated Risk';
            showToast("Lockdown Overridden. Resuming normal operations.", "success");
        }
        lucide.createIcons();
    });

    document.querySelectorAll('.config-toggle').forEach(toggle => {
        toggle.addEventListener('change', (e) => {
            const name = e.target.getAttribute('data-name');
            if(e.target.checked) showToast(`${name} enabled.`, 'success');
            else showToast(`WARNING: ${name} is now disabled.`, 'warning');
        });
    });

    const searchInput = document.getElementById('global-search');
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const tbodies = document.querySelectorAll('#alerts-table tbody tr');
        let visibleCount = 0;
        tbodies.forEach(row => {
            if(row.innerText.toLowerCase().includes(query)) {
                row.style.display = ''; visibleCount++;
            } else {
                row.style.display = 'none';
            }
        });
        const noResults = document.getElementById('no-results');
        if (noResults) {
            if (visibleCount === 0) noResults.classList.remove('hidden');
            else noResults.classList.add('hidden');
        }
    });

    // =============== CHARTS ===============
    const ctx = document.getElementById('trafficChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(248, 81, 73, 0.5)');
    gradient.addColorStop(1, 'rgba(248, 81, 73, 0.0)');
    Chart.defaults.color = '#8b949e';
    Chart.defaults.font.family = "'Inter', sans-serif";
    
    // We will dynamically push to this data array
    const chartDataFailed = [12, 19, 15, 25, 22, 140, 350, 420, 0];
    const chartDataNormal = [40, 45, 42, 50, 48, 45, 55, 40, 45];
    const chartLabels = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '10:40', '10:45', 'Now'];

    const trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Failed Login Attempts',
                data: chartDataFailed,
                borderColor: '#f85149',
                backgroundColor: gradient,
                borderWidth: 2,
                pointBackgroundColor: '#f85149',
                pointBorderColor: '#fff',
                fill: true,
                tension: 0.4
            },
            {
                label: 'Normal Traffic Activity',
                data: chartDataNormal,
                borderColor: '#2f81f7',
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 6 } } },
            scales: { y: { beginAtZero: true, grid: { color: 'rgba(48, 54, 61, 0.5)' } }, x: { grid: { display: false } } }
        }
    });

    // Live chart updating tick (every 5 seconds)
    setInterval(() => {
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        
        // Add new data point (0 failures baseline, random normal traffic)
        chartLabels.push(timeStr);
        chartDataFailed.push(0);
        chartDataNormal.push(35 + Math.floor(Math.random() * 20)); // Baseline normal activity
        
        // Remove oldest data point to keep graph scrolling
        if (chartLabels.length > 20) {
            chartLabels.shift();
            chartDataFailed.shift();
            chartDataNormal.shift();
        }
        
        trafficChart.update();
    }, 5000);

    // =============== REAL-TIME DATA FROM LOCALSTORAGE ===============
    let totalAlerts = 1204;
    let autoIpBlocks = 128;
    let failedLoginCount = 842;
    
    // Check local storage for logs passed from login.html
    let lastLogCount = JSON.parse(localStorage.getItem('cfi_logs') || '[]').length;
    
    function checkForNewLogs() {
        const logs = JSON.parse(localStorage.getItem('cfi_logs') || '[]');
        if(logs.length > lastLogCount) {
            const newLogs = logs.slice(lastLogCount);
            
            newLogs.forEach(log => {
                totalAlerts++;
                document.getElementById('total-alerts-val').innerText = totalAlerts.toLocaleString();
                
                // If it was a failed login, update chart and metrics
                if(!log.success) {
                    failedLoginCount++;
                    document.querySelector('.metric-card:nth-child(2) .metric-value').innerText = failedLoginCount;
                    
                    // Add brute force detection logic (many fails)
                    chartDataFailed[chartDataFailed.length - 1] += 10; // bump graph visually
                    trafficChart.update();
                    
                    if (chartDataFailed[chartDataFailed.length - 1] > 50) {
                        autoIpBlocks++;
                        document.getElementById('active-blocks-val').innerText = `${autoIpBlocks} IPs`;
                    }
                }

                // Append to Alert Table
                addAlertRow(log);
            });
            
            lastLogCount = logs.length;
        }
    }

    function addAlertRow(log) {
        const tbody = document.getElementById('alert-tbody');
        if (!tbody) return;
        
        const tr = document.createElement('tr');
        const badgeClass = log.type === 'critical' ? 'danger' : (log.type === 'info' ? 'info' : 'warning');
        let badgeHtml = `<span class="badge ${badgeClass}">${log.type.toUpperCase()}</span>`;
        
        const dateObj = new Date(log.timestamp);
        const timeStr = `${dateObj.getHours()}:${String(dateObj.getMinutes()).padStart(2, '0')}:${String(dateObj.getSeconds()).padStart(2, '0')}`;
        
        tr.className = `alert-row ${log.type}`;
        tr.innerHTML = `
            <td>${timeStr}</td>
            <td>${badgeHtml}</td>
            <td class="event-desc">${log.desc}</td>
            <td class="event-ip">${log.ip}</td>
            <td>${log.action}</td>
        `;
        
        tr.style.animation = "fade-in 0.5s ease-out forwards";
        
        if(document.getElementById('global-search').value === '') {
            tbody.insertBefore(tr, tbody.firstChild);
            if(tbody.children.length > 7) {
                tbody.removeChild(tbody.lastChild);
            }
        }
        
        // Show a quick toast
        showToast(`New Incident Logged: ${log.desc}`, log.type === 'critical' ? 'danger' : 'info');
    }

    // Check for new logs from login.html every 1 second
    setInterval(checkForNewLogs, 1000);

    // Also listen to Storage Event (cross-tab interaction)
    window.addEventListener('storage', (e) => {
        if(e.key === 'cfi_logs') checkForNewLogs();
    });

});
