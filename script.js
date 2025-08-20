// Alarm Clock Application
class AlarmClock {
    constructor() {
        this.alarms = [];
        this.currentAlarm = null;
        this.alarmSound = document.getElementById('alarmSound');
        this.init();
    }

    init() {
        this.loadAlarmsFromStorage();
        this.setupEventListeners();
        this.updateCurrentTime();
        this.checkAlarms();
        this.setupTheme();
        this.createDefaultAlarmSound();
        
        // Update time every second
        setInterval(() => {
            this.updateCurrentTime();
            this.checkAlarms();
            this.updateNextAlarmCountdown();
        }, 1000);
    }

    setupEventListeners() {
        // Add alarm button
        document.getElementById('addAlarmBtn').addEventListener('click', () => this.addAlarm());
        
        // Stop alarm button
        document.getElementById('stopAlarmBtn').addEventListener('click', () => this.stopAlarm());
        
        // Snooze alarm button
        document.getElementById('snoozeAlarmBtn').addEventListener('click', () => this.snoozeAlarm());
        
        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        
        // Enter key support for inputs
        document.getElementById('alarmTime').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addAlarm();
        });
        
        document.getElementById('alarmLabel').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addAlarm();
        });
    }

    updateCurrentTime() {
        const now = new Date();
        const timeElement = document.getElementById('currentTime');
        const dateElement = document.getElementById('currentDate');
        
        // Format time
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        const seconds = now.getSeconds().toString().padStart(2, '0');
        timeElement.textContent = `${hours}:${minutes}:${seconds}`;
        
        // Format date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }

    addAlarm() {
        const timeInput = document.getElementById('alarmTime');
        const labelInput = document.getElementById('alarmLabel');
        
        if (!timeInput.value) {
            this.showNotification('Please select a time for the alarm', 'error');
            return;
        }
        
        const alarm = {
            id: Date.now(),
            time: timeInput.value,
            label: labelInput.value || 'Alarm',
            active: true,
            snoozed: false
        };
        
        this.alarms.push(alarm);
        this.saveAlarmsToStorage();
        this.renderAlarms();
        
        // Clear inputs
        timeInput.value = '';
        labelInput.value = '';
        
        // Update alarm icon
        document.getElementById('alarmIcon').classList.add('active');
        
        this.showNotification('Alarm added successfully', 'success');
    }

    deleteAlarm(id) {
        this.alarms = this.alarms.filter(alarm => alarm.id !== id);
        this.saveAlarmsToStorage();
        this.renderAlarms();
        
        if (this.alarms.length === 0) {
            document.getElementById('alarmIcon').classList.remove('active');
        }
        
        this.showNotification('Alarm deleted', 'info');
    }

    toggleAlarm(id) {
        const alarm = this.alarms.find(a => a.id === id);
        if (alarm) {
            alarm.active = !alarm.active;
            this.saveAlarmsToStorage();
            this.renderAlarms();
            
            const status = alarm.active ? 'activated' : 'deactivated';
            this.showNotification(`Alarm ${status}`, 'info');
        }
    }

    renderAlarms() {
        const alarmsList = document.getElementById('alarmsList');
        
        if (this.alarms.length === 0) {
            alarmsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">⏰</div>
                    <p>No alarms set yet</p>
                </div>
            `;
            return;
        }
        
        // Sort alarms by time
        const sortedAlarms = [...this.alarms].sort((a, b) => {
            return a.time.localeCompare(b.time);
        });
        
        alarmsList.innerHTML = sortedAlarms.map(alarm => `
            <div class="alarm-item ${alarm.active ? 'active' : ''}" data-id="${alarm.id}">
                <div class="alarm-info">
                    <div class="alarm-time">${this.formatTime(alarm.time)}</div>
                    <div class="alarm-label">${alarm.label}</div>
                </div>
                <div class="alarm-controls">
                    <button class="toggle-btn ${!alarm.active ? 'inactive' : ''}" 
                            onclick="alarmClock.toggleAlarm(${alarm.id})">
                        ${alarm.active ? 'ON' : 'OFF'}
                    </button>
                    <button class="delete-btn" onclick="alarmClock.deleteAlarm(${alarm.id})">
                        Delete
                    </button>
                </div>
            </div>
        `).join('');
    }

    formatTime(time24) {
        const [hours, minutes] = time24.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    }

    checkAlarms() {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
        
        this.alarms.forEach(alarm => {
            if (alarm.active && alarm.time === currentTime && !alarm.triggered) {
                this.triggerAlarm(alarm);
                alarm.triggered = true;
                
                // Reset triggered flag after 1 minute
                setTimeout(() => {
                    alarm.triggered = false;
                }, 60000);
            }
        });
    }

    triggerAlarm(alarm) {
        this.currentAlarm = alarm;
        
        // Show modal
        const modal = document.getElementById('alarmModal');
        const message = document.getElementById('alarmMessage');
        modal.classList.add('active');
        message.textContent = `${alarm.label} - ${this.formatTime(alarm.time)}`;
        
        // Play sound
        this.playAlarmSound();
        
        // Add ringing animation to icon
        document.getElementById('alarmIcon').classList.add('ringing');
        
        // Browser notification (if permission granted)
        this.showBrowserNotification(alarm);
    }

    stopAlarm() {
        if (this.currentAlarm) {
            // Stop sound
            this.alarmSound.pause();
            this.alarmSound.currentTime = 0;
            
            // Hide modal
            document.getElementById('alarmModal').classList.remove('active');
            
            // Remove ringing animation
            document.getElementById('alarmIcon').classList.remove('ringing');
            
            this.currentAlarm = null;
        }
    }

    snoozeAlarm() {
        if (this.currentAlarm) {
            this.stopAlarm();
            
            // Create snooze alarm for 5 minutes later
            const now = new Date();
            now.setMinutes(now.getMinutes() + 5);
            
            const snoozeAlarm = {
                id: Date.now(),
                time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
                label: `${this.currentAlarm.label} (Snoozed)`,
                active: true,
                snoozed: true
            };
            
            this.alarms.push(snoozeAlarm);
            this.saveAlarmsToStorage();
            this.renderAlarms();
            
            this.showNotification('Alarm snoozed for 5 minutes', 'info');
        }
    }

    playAlarmSound() {
        // Create a simple beep sound using Web Audio API as fallback
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            // Create beeping pattern
            const beepDuration = 0.2;
            const beepInterval = 0.3;
            let time = audioContext.currentTime;
            
            for (let i = 0; i < 10; i++) {
                gainNode.gain.setValueAtTime(0.3, time);
                gainNode.gain.exponentialRampToValueAtTime(0.01, time + beepDuration);
                time += beepInterval;
            }
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 3);
            
            // Repeat the pattern
            if (this.currentAlarm) {
                this.soundInterval = setInterval(() => {
                    if (this.currentAlarm) {
                        this.playAlarmSound();
                    } else {
                        clearInterval(this.soundInterval);
                    }
                }, 3500);
            }
        } catch (error) {
            console.log('Web Audio API not supported, using fallback');
            // Fallback to HTML5 audio
            this.alarmSound.play().catch(e => console.log('Audio play failed:', e));
        }
    }

    createDefaultAlarmSound() {
        // Create a data URI for a simple beep sound
        const audioData = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBDGH0fPTgjMGHm7A7+OZURE';
        this.alarmSound.src = audioData;
    }

    showBrowserNotification(alarm) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('⏰ Alarm Ringing!', {
                body: `${alarm.label} - ${this.formatTime(alarm.time)}`,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text y="20" font-size="20">⏰</text></svg>',
                requireInteraction: true
            });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }

    updateNextAlarmCountdown() {
        const activeAlarms = this.alarms.filter(a => a.active);
        if (activeAlarms.length === 0) {
            document.getElementById('nextAlarmTime').textContent = 'No active alarms';
            return;
        }
        
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        
        let nextAlarm = null;
        let minDiff = Infinity;
        
        activeAlarms.forEach(alarm => {
            const [hours, minutes] = alarm.time.split(':').map(Number);
            const alarmMinutes = hours * 60 + minutes;
            
            let diff = alarmMinutes - currentMinutes;
            if (diff <= 0) {
                diff += 24 * 60; // Next day
            }
            
            if (diff < minDiff) {
                minDiff = diff;
                nextAlarm = alarm;
            }
        });
        
        if (nextAlarm) {
            const hours = Math.floor(minDiff / 60);
            const minutes = minDiff % 60;
            const seconds = 60 - now.getSeconds();
            
            const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            document.getElementById('nextAlarmTime').textContent = timeString;
        }
    }

    showNotification(message, type = 'info') {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 0.5rem;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            z-index: 2000;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // Theme Management
    setupTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }

    // Local Storage Management
    saveAlarmsToStorage() {
        localStorage.setItem('alarms', JSON.stringify(this.alarms));
    }

    loadAlarmsFromStorage() {
        const stored = localStorage.getItem('alarms');
        if (stored) {
            this.alarms = JSON.parse(stored);
            // Reset triggered flags
            this.alarms.forEach(alarm => alarm.triggered = false);
            this.renderAlarms();
            
            if (this.alarms.length > 0) {
                document.getElementById('alarmIcon').classList.add('active');
            }
        }
    }
}

// Initialize the alarm clock when DOM is loaded
let alarmClock;
document.addEventListener('DOMContentLoaded', () => {
    alarmClock = new AlarmClock();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});

// Add CSS animations dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);