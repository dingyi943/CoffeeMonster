class CoffeeBot {
    constructor() {
        this.currentDate = new Date();
        this.currentMonth = this.currentDate.getMonth();
        this.currentYear = this.currentDate.getFullYear();
        this.assignments = this.loadAssignments();
        this.settings = this.loadSettings();
        this.teamMembers = this.loadTeamMembers();
        this.notices = this.loadNotices();
        
        // Autocomplete properties
        this.currentSuggestionIndex = -1;
        this.filteredSuggestions = [];
        
        this.initializeElements();
        this.bindEvents();
        this.renderCalendar();
        this.initializeSettings();
        this.renderTeamOverview();
        this.renderNoticeList();
    }
    
    initializeElements() {
        this.calendarDays = document.getElementById('calendarDays');
        this.currentMonthElement = document.getElementById('currentMonth');
        this.prevMonthBtn = document.getElementById('prevMonth');
        this.nextMonthBtn = document.getElementById('nextMonth');
        this.modal = document.getElementById('nameModal');
        this.modalDate = document.getElementById('modalDate');
        this.nameInput = document.getElementById('nameInput');
        this.addNameBtn = document.getElementById('addName');
        this.assignedNames = document.getElementById('assignedNames');
        this.closeBtn = document.querySelector('.close');
        this.nameSuggestions = document.getElementById('nameSuggestions');
        
        // Settings elements
        this.settingsBtn = document.getElementById('settingsBtn');
        this.settingsModal = document.getElementById('settingsModal');
        this.closeSettingsBtn = document.getElementById('closeSettings');
        this.webhookUrl = document.getElementById('webhookUrl');
        this.testWebhookBtn = document.getElementById('testWebhook');
        this.webhookStatus = document.getElementById('webhookStatus');
        this.dailyReminders = document.getElementById('dailyReminders');
        this.notifyOnAssign = document.getElementById('notifyOnAssign');
        this.notifyOnRemove = document.getElementById('notifyOnRemove');
        this.saveSettingsBtn = document.getElementById('saveSettings');
        this.cancelSettingsBtn = document.getElementById('cancelSettings');
        
        // Team management elements
        this.teamMembersContainer = document.getElementById('teamMembers');
        this.teamMemberInput = document.getElementById('teamMemberInput');
        this.addTeamMemberBtn = document.getElementById('addTeamMember');
        this.teamMembersList = document.getElementById('teamMembersList');

        // Notice board elements
        this.noticeInput = document.getElementById('noticeInput');
        this.addNoticeBtn = document.getElementById('addNotice');
        this.noticeList = document.getElementById('noticeList');
    }
    
    bindEvents() {
        this.prevMonthBtn.addEventListener('click', () => this.changeMonth(-1));
        this.nextMonthBtn.addEventListener('click', () => this.changeMonth(1));
        this.addNameBtn.addEventListener('click', () => this.addName());
        this.nameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (this.currentSuggestionIndex >= 0) {
                    this.selectSuggestion(this.currentSuggestionIndex);
                } else {
                    this.addName();
                }
            }
        });
        this.nameInput.addEventListener('input', () => this.handleInput());
        this.nameInput.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.nameInput.addEventListener('blur', () => {
            // Delay hiding suggestions to allow clicking on them
            setTimeout(() => this.hideSuggestions(), 150);
        });
        this.closeBtn.addEventListener('click', () => this.closeModal());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeModal();
        });
        
        // Settings events
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeSettingsBtn.addEventListener('click', () => this.closeSettings());
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) this.closeSettings();
        });
        this.testWebhookBtn.addEventListener('click', () => this.testWebhook());
        this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        this.cancelSettingsBtn.addEventListener('click', () => this.closeSettings());
        
        // Team management events
        if (this.addTeamMemberBtn) {
            this.addTeamMemberBtn.addEventListener('click', () => this.addTeamMember());
        }
        if (this.teamMemberInput) {
            this.teamMemberInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addTeamMember();
            });
        }

        // Notice board events
        if (this.addNoticeBtn) {
            this.addNoticeBtn.addEventListener('click', () => this.addNotice());
        }
        if (this.noticeInput) {
            this.noticeInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addNotice();
            });
        }
    }
    
    changeMonth(direction) {
        this.currentMonth += direction;
        if (this.currentMonth < 0) {
            this.currentMonth = 11;
            this.currentYear--;
        } else if (this.currentMonth > 11) {
            this.currentMonth = 0;
            this.currentYear++;
        }
        this.renderCalendar();
    }
    
    renderCalendar() {
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        this.currentMonthElement.textContent = `${monthNames[this.currentMonth]} ${this.currentYear}`;
        
        const firstDay = new Date(this.currentYear, this.currentMonth, 1);
        const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());
        
        this.calendarDays.innerHTML = '';
        
        const today = new Date();
        const isCurrentMonth = today.getMonth() === this.currentMonth && today.getFullYear() === this.currentYear;
        
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            
            if (date.getMonth() !== this.currentMonth) {
                dayElement.classList.add('other-month');
            }
            
            if (isCurrentMonth && date.getDate() === today.getDate()) {
                dayElement.classList.add('today');
            }
            
            dayElement.innerHTML = `
                <div class="day-number">${date.getDate()}</div>
                <div class="assigned-names" id="names-${this.getDateKey(date)}"></div>
            `;
            
            dayElement.addEventListener('click', () => this.openModal(date));
            this.calendarDays.appendChild(dayElement);
            
            this.renderDayAssignments(date);
        }
    }
    
    renderDayAssignments(date) {
        const dateKey = this.getDateKey(date);
        const namesContainer = document.getElementById(`names-${dateKey}`);
        const assignments = this.assignments[dateKey] || [];
        
        namesContainer.innerHTML = '';
        assignments.forEach(name => {
            const nameTag = document.createElement('div');
            nameTag.className = 'name-tag';
            nameTag.textContent = name;
            nameTag.title = name; // Add tooltip for full name
            namesContainer.appendChild(nameTag);
        });
    }
    
    openModal(date) {
        this.selectedDate = date;
        const dateKey = this.getDateKey(date);
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        this.modalDate.textContent = `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
        this.renderModalAssignments();
        this.modal.style.display = 'block';
        this.nameInput.focus();
    }
    
    closeModal() {
        this.modal.style.display = 'none';
        this.nameInput.value = '';
        this.selectedDate = null;
        this.hideSuggestions();
    }
    
    addName() {
        const name = this.nameInput.value.trim();
        if (!name) return;
        
        const dateKey = this.getDateKey(this.selectedDate);
        if (!this.assignments[dateKey]) {
            this.assignments[dateKey] = [];
        }
        
        // Check if this person is already assigned
        if (this.assignments[dateKey].includes(name)) {
            this.nameInput.value = '';
            return; // Person already assigned, do nothing
        }
        
        // If there's already someone assigned, remove them first
        if (this.assignments[dateKey].length > 0) {
            const previousPerson = this.assignments[dateKey][0];
            this.assignments[dateKey] = []; // Clear the array
            
            // Send notification for removal if enabled
            if (this.settings.notifyOnRemove) {
                this.sendWebhookNotification('remove', previousPerson, this.selectedDate);
            }
        }
        
        // Add the new person
        this.assignments[dateKey].push(name);
        this.saveAssignments();
        this.renderModalAssignments();
        this.renderDayAssignments(this.selectedDate);
        
        // Send notification for new assignment if enabled
        if (this.settings.notifyOnAssign) {
            this.sendWebhookNotification('assign', name, this.selectedDate);
        }
        
        this.nameInput.value = '';
        this.hideSuggestions();
    }
    
    removeName(name) {
        const dateKey = this.getDateKey(this.selectedDate);
        if (this.assignments[dateKey]) {
            this.assignments[dateKey] = this.assignments[dateKey].filter(n => n !== name);
            this.saveAssignments();
            this.renderModalAssignments();
            this.renderDayAssignments(this.selectedDate);
            
            // Send notification if enabled
            if (this.settings.notifyOnRemove) {
                this.sendWebhookNotification('remove', name, this.selectedDate);
            }
        }
    }
    
    renderModalAssignments() {
        const dateKey = this.getDateKey(this.selectedDate);
        const assignments = this.assignments[dateKey] || [];
        
        this.assignedNames.innerHTML = '';
        assignments.forEach(name => {
            const nameItem = document.createElement('div');
            nameItem.className = 'assigned-name-item';
            nameItem.innerHTML = `
                <span>${name}</span>
                <button class="remove-name" onclick="coffeeBot.removeName('${name}')">Remove</button>
            `;
            this.assignedNames.appendChild(nameItem);
        });
    }
    
    getDateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }
    
    saveAssignments() {
        localStorage.setItem('coffeeBotAssignments', JSON.stringify(this.assignments));
    }
    
    loadAssignments() {
        const saved = localStorage.getItem('coffeeBotAssignments');
        return saved ? JSON.parse(saved) : {};
    }
    
    // Settings and Webhook Methods
    loadSettings() {
        const saved = localStorage.getItem('coffeeBotSettings');
        return saved ? JSON.parse(saved) : {
            webhookUrl: '',
            dailyReminders: false,
            notifyOnAssign: true,
            notifyOnRemove: false
        };
    }
    
    saveSettings() {
        this.settings = {
            webhookUrl: this.webhookUrl.value,
            dailyReminders: this.dailyReminders.checked,
            notifyOnAssign: this.notifyOnAssign.checked,
            notifyOnRemove: this.notifyOnRemove.checked
        };
        localStorage.setItem('coffeeBotSettings', JSON.stringify(this.settings));
        this.closeSettings();
        this.showWebhookStatus('Settings saved successfully!', 'success');
    }
    
    initializeSettings() {
        this.webhookUrl.value = this.settings.webhookUrl;
        this.dailyReminders.checked = this.settings.dailyReminders;
        this.notifyOnAssign.checked = this.settings.notifyOnAssign;
        this.notifyOnRemove.checked = this.settings.notifyOnRemove;
    }
    
    openSettings() {
        this.settingsModal.style.display = 'block';
        this.initializeSettings();
    }
    
    closeSettings() {
        this.settingsModal.style.display = 'none';
    }
    
    async testWebhook() {
        const url = this.webhookUrl.value.trim();
        if (!url) {
            this.showWebhookStatus('Please enter a webhook URL', 'error');
            return;
        }
        
        if (!url.includes('chat.googleapis.com')) {
            this.showWebhookStatus('Please enter a valid Google Chat webhook URL', 'error');
            return;
        }
        
        try {
            const testMessage = {
                text: "☕ Coffee Bot test message! Your webhook is working correctly."
            };
            
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(testMessage)
            });
            
            if (response.ok) {
                this.showWebhookStatus('✅ Webhook test successful!', 'success');
            } else {
                this.showWebhookStatus('❌ Webhook test failed. Check your URL.', 'error');
            }
        } catch (error) {
            this.showWebhookStatus('❌ Webhook test failed: ' + error.message, 'error');
        }
    }
    
    showWebhookStatus(message, type) {
        this.webhookStatus.textContent = message;
        this.webhookStatus.className = type;
        setTimeout(() => {
            this.webhookStatus.style.display = 'none';
        }, 5000);
    }
    
    async sendWebhookNotification(action, name, date) {
        if (!this.settings.webhookUrl) return;
        
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        const dateStr = `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
        
        let message;
        if (action === 'assign') {
            message = {
                text: `☕ *Coffee Bot Update*\n\n${name} has been assigned to clean the coffee machine on ${dateStr}.`,
                cards: [{
                    sections: [{
                        widgets: [{
                            textParagraph: {
                                text: `📅 **Date:** ${dateStr}\n👤 **Assigned:** ${name}\n☕ **Task:** Coffee machine cleaning`
                            }
                        }]
                    }]
                }]
            };
        } else if (action === 'remove') {
            message = {
                text: `☕ *Coffee Bot Update*\n\n${name} has been removed from coffee machine cleaning duty on ${dateStr}.`
            };
        }
        
        try {
            await fetch(this.settings.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(message)
            });
        } catch (error) {
            console.error('Failed to send webhook notification:', error);
        }
    }
    
    // Daily reminder functionality
    checkDailyReminders() {
        if (!this.settings.dailyReminders || !this.settings.webhookUrl) return;
        
        const today = new Date();
        const todayKey = this.getDateKey(today);
        const assignments = this.assignments[todayKey] || [];
        
        if (assignments.length > 0) {
            const names = assignments.join(', ');
            const message = {
                text: `☕ *Daily Coffee Reminder*\n\nGood morning! Today's coffee machine cleaning duty: ${names}\n\nHave a great day! ☕`
            };
            
            this.sendWebhookMessage(message);
        }
    }
    
    async sendWebhookMessage(message) {
        try {
            await fetch(this.settings.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(message)
            });
        } catch (error) {
            console.error('Failed to send webhook message:', error);
        }
    }
    
    // Autocomplete Methods
    handleInput() {
        const query = this.nameInput.value.toLowerCase().trim();
        
        if (query.length === 0) {
            this.hideSuggestions();
            return;
        }
        
        // Filter team members that start with the query
        this.filteredSuggestions = this.teamMembers.filter(member => 
            member.toLowerCase().startsWith(query)
        );
        
        if (this.filteredSuggestions.length > 0) {
            this.showSuggestions();
        } else {
            this.hideSuggestions();
        }
    }
    
    handleKeyDown(e) {
        if (!this.nameSuggestions.style.display || this.nameSuggestions.style.display === 'none') {
            return;
        }
        
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this.currentSuggestionIndex = Math.min(
                    this.currentSuggestionIndex + 1, 
                    this.filteredSuggestions.length - 1
                );
                this.updateHighlight();
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.currentSuggestionIndex = Math.max(this.currentSuggestionIndex - 1, -1);
                this.updateHighlight();
                break;
            case 'Escape':
                this.hideSuggestions();
                this.nameInput.blur();
                break;
        }
    }
    
    showSuggestions() {
        this.nameSuggestions.innerHTML = '';
        this.currentSuggestionIndex = -1;
        
        this.filteredSuggestions.forEach((member, index) => {
            const suggestionItem = document.createElement('div');
            suggestionItem.className = 'suggestion-item';
            suggestionItem.textContent = member;
            suggestionItem.addEventListener('click', () => this.selectSuggestion(index));
            this.nameSuggestions.appendChild(suggestionItem);
        });
        
        this.nameSuggestions.style.display = 'block';
    }
    
    hideSuggestions() {
        this.nameSuggestions.style.display = 'none';
        this.currentSuggestionIndex = -1;
    }
    
    updateHighlight() {
        const items = this.nameSuggestions.querySelectorAll('.suggestion-item');
        items.forEach((item, index) => {
            item.classList.toggle('highlighted', index === this.currentSuggestionIndex);
        });
    }
    
    selectSuggestion(index) {
        if (index >= 0 && index < this.filteredSuggestions.length) {
            this.nameInput.value = this.filteredSuggestions[index];
            this.hideSuggestions();
            this.addName();
        }
    }
    
    // Team Management Methods
    loadTeamMembers() {
        const saved = localStorage.getItem('coffeeBotTeamMembers');
        return saved ? JSON.parse(saved) : [];
    }
    
    saveTeamMembers() {
        localStorage.setItem('coffeeBotTeamMembers', JSON.stringify(this.teamMembers));
    }
    
    addTeamMember() {
        const name = this.teamMemberInput.value.trim();
        if (!name) return;
        
        if (!this.teamMembers.includes(name)) {
            this.teamMembers.push(name);
            this.saveTeamMembers();
            this.renderTeamOverview();
            this.renderTeamMembersList();
        }
        
        this.teamMemberInput.value = '';
    }
    
    removeTeamMember(name) {
        this.teamMembers = this.teamMembers.filter(member => member !== name);
        this.saveTeamMembers();
        this.renderTeamOverview();
        this.renderTeamMembersList();
    }
    
    renderTeamOverview() {
        this.teamMembersContainer.innerHTML = '';
        
        if (this.teamMembers.length === 0) {
            this.teamMembersContainer.innerHTML = '<p class="no-members">No team members yet</p>';
            return;
        }
        
        this.teamMembers.forEach(member => {
            const memberElement = document.createElement('div');
            memberElement.className = 'team-member';
            memberElement.innerHTML = `
                <span>${member}</span>
                <button class="team-member-remove" onclick="coffeeBot.removeTeamMember('${member}')">×</button>
            `;
            this.teamMembersContainer.appendChild(memberElement);
        });
    }
    
    renderTeamMembersList() {
        this.teamMembersList.innerHTML = '';
        
        this.teamMembers.forEach(member => {
            const memberElement = document.createElement('div');
            memberElement.className = 'assigned-name-item';
            memberElement.innerHTML = `
                <span>${member}</span>
                <button class="remove-name" onclick="coffeeBot.removeTeamMember('${member}')">Remove</button>
            `;
            this.teamMembersList.appendChild(memberElement);
        });
    }

    // Notice Board Methods
    loadNotices() {
        const saved = localStorage.getItem('coffeeBotNotices');
        return saved ? JSON.parse(saved) : [];
    }

    saveNotices() {
        localStorage.setItem('coffeeBotNotices', JSON.stringify(this.notices));
    }

    addNotice() {
        const text = (this.noticeInput?.value || '').trim();
        if (!text) return;
        const notice = {
            id: Date.now(),
            text,
            createdAt: new Date().toISOString()
        };
        this.notices.unshift(notice);
        this.saveNotices();
        this.renderNoticeList();
        this.noticeInput.value = '';
    }

    removeNotice(id) {
        this.notices = this.notices.filter(n => n.id !== id);
        this.saveNotices();
        this.renderNoticeList();
    }

    renderNoticeList() {
        if (!this.noticeList) return;
        this.noticeList.innerHTML = '';
        if (this.notices.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'no-members';
            empty.textContent = 'No notices yet';
            this.noticeList.appendChild(empty);
            return;
        }
        this.notices.forEach((n) => {
            const item = document.createElement('div');
            item.className = 'notice-item';
            item.innerHTML = `
                <span class="notice-text" title="${n.text}">${n.text}</span>
                <button class="notice-remove" onclick="coffeeBot.removeNotice(${n.id})">Remove</button>
            `;
            this.noticeList.appendChild(item);
        });
    }
}

// Initialize the app when the page loads
let coffeeBot;
document.addEventListener('DOMContentLoaded', () => {
    coffeeBot = new CoffeeBot();
    
    // Check for daily reminders on app load
    setTimeout(() => {
        coffeeBot.checkDailyReminders();
    }, 1000);
});
