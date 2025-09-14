// Alerts page functionality for ZESU website
class AlertsPage {
    constructor() {
        this.departments = [];
        this.alerts = [];
        this.filteredAlerts = [];
        this.currentDepartment = null;
        this.currentYear = null;
        this.currentType = null;
        this.currentDateRange = null;
        this.sortBy = 'date';
        this.sortOrder = 'desc';
        this.searchQuery = '';
        this.isLoading = false;
        
        this.init();
    }

    // Initialize alerts page
    async init() {
        // Wait for utils to be available
        if (typeof window.utils === 'undefined') {
            setTimeout(() => this.init(), 100);
            return;
        }
        
        try {
            this.isLoading = true;
            window.utils.showLoading();
            
            // Get parameters from URL
            const deptSlug = window.utils.getURLParam('slug');
            const year = window.utils.getURLParam('year');
            const type = window.utils.getURLParam('type');
            
            if (deptSlug) this.currentDepartment = deptSlug;
            if (year) this.currentYear = parseInt(year);
            if (type) this.currentType = type;
            
            // Load data
            await this.loadData();
            
            // Setup page
            this.renderFilters();
            this.renderStatistics();
            this.applyFilters();
            this.renderAlerts();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing alerts page:', error);
            this.showError('حدث خطأ في تحميل التنبيهات والإعلانات');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load all required data
    async loadData() {
        // Load departments
        this.departments = await window.utils.loadDepartments();
        
        // Load alerts from all departments
        await this.loadAllAlerts();
        
        // Update page title
        if (this.currentDepartment) {
            const dept = this.departments.find(d => d.slug === this.currentDepartment);
            document.title = `التنبيهات - ${dept?.name || 'القسم'} - اتحاد طلاب هندسة الزقازيق`;
        } else {
            document.title = 'التنبيهات والإعلانات - اتحاد طلاب هندسة الزقازيق';
        }
    }

    // Load alerts from all departments
    async loadAllAlerts() {
        this.alerts = [];
        
        for (const dept of this.departments) {
            for (let year = 1; year <= 2; year++) {
                try {
                    const deptAlerts = await window.utils.loadAlerts(dept.slug, year);
                    if (deptAlerts && Array.isArray(deptAlerts)) {
                        deptAlerts.forEach(alert => {
                            this.alerts.push({
                                ...alert,
                                department: dept.slug,
                                departmentName: dept.name,
                                departmentColor: dept.color,
                                year
                            });
                        });
                    }
                } catch (error) {
                    // Skip missing files
                }
            }
        }
        
        // Sort alerts by date (latest first)
        this.alerts.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Render filters section
    renderFilters() {
        const container = document.getElementById('alertsFilters');
        if (!container) return;
        
        container.innerHTML = `
            <div class="alerts-filters">
                <div class="filters-section">
                    <h3>تصفية التنبيهات</h3>
                    
                    <div class="filters-grid">
                        <div class="filter-group">
                            <label for="departmentFilter">القسم:</label>
                            <select id="departmentFilter">
                                <option value="">جميع الأقسام</option>
                                ${this.departments.map(dept => `
                                    <option value="${dept.slug}" ${this.currentDepartment === dept.slug ? 'selected' : ''}>
                                        ${dept.name}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        
                        <div class="filter-group">
                            <label for="yearFilter">السنة الدراسية:</label>
                            <select id="yearFilter">
                                <option value="">جميع السنوات</option>
                                <option value="1" ${this.currentYear === 1 ? 'selected' : ''}>السنة الأولى</option>
                                <option value="2" ${this.currentYear === 2 ? 'selected' : ''}>السنة الثانية</option>
                            </select>
                        </div>
                        
                        <div class="filter-group">
                            <label for="typeFilter">نوع التنبيه:</label>
                            <select id="typeFilter">
                                <option value="">جميع الأنواع</option>
                                <option value="exam" ${this.currentType === 'exam' ? 'selected' : ''}>امتحانات</option>
                                <option value="assignment" ${this.currentType === 'assignment' ? 'selected' : ''}>تكليفات</option>
                                <option value="announcement" ${this.currentType === 'announcement' ? 'selected' : ''}>إعلانات</option>
                                <option value="schedule" ${this.currentType === 'schedule' ? 'selected' : ''}>جداول</option>
                                <option value="urgent" ${this.currentType === 'urgent' ? 'selected' : ''}>عاجل</option>
                                <option value="info" ${this.currentType === 'info' ? 'selected' : ''}>معلومات</option>
                            </select>
                        </div>
                        
                        <div class="filter-group">
                            <label for="dateRangeFilter">الفترة الزمنية:</label>
                            <select id="dateRangeFilter">
                                <option value="">جميع التواريخ</option>
                                <option value="today">اليوم</option>
                                <option value="week">هذا الأسبوع</option>
                                <option value="month">هذا الشهر</option>
                                <option value="semester">هذا الفصل</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="filters-actions">
                        <button class="btn btn-primary" onclick="window.alertsPage.applyFilters()">
                            تطبيق التصفية
                        </button>
                        <button class="btn btn-outline" onclick="window.alertsPage.clearFilters()">
                            إلغاء التصفية
                        </button>
                    </div>
                </div>
                
                <div class="search-section">
                    <div class="search-box">
                        <input type="text" 
                               id="alertsSearch" 
                               placeholder="البحث في التنبيهات..."
                               value="${this.searchQuery}">
                        <button class="search-btn" onclick="window.alertsPage.performSearch()">
                            🔍
                        </button>
                    </div>
                    
                    ${this.searchQuery ? `
                        <button class="clear-search-btn" onclick="window.alertsPage.clearSearch()">
                            إلغاء البحث
                        </button>
                    ` : ''}
                </div>
                
                <div class="sort-section">
                    <label for="sortSelect">ترتيب حسب:</label>
                    <select id="sortSelect">
                        <option value="date-desc" ${this.sortBy === 'date' && this.sortOrder === 'desc' ? 'selected' : ''}>
                            التاريخ (الأحدث أولاً)
                        </option>
                        <option value="date-asc" ${this.sortBy === 'date' && this.sortOrder === 'asc' ? 'selected' : ''}>
                            التاريخ (الأقدم أولاً)
                        </option>
                        <option value="title-asc" ${this.sortBy === 'title' && this.sortOrder === 'asc' ? 'selected' : ''}>
                            العنوان (أ-ي)
                        </option>
                        <option value="type-asc" ${this.sortBy === 'type' && this.sortOrder === 'asc' ? 'selected' : ''}>
                            النوع
                        </option>
                        <option value="department-asc" ${this.sortBy === 'department' && this.sortOrder === 'asc' ? 'selected' : ''}>
                            القسم
                        </option>
                    </select>
                </div>
            </div>
        `;
    }

    // Render statistics
    renderStatistics() {
        const container = document.getElementById('alertsStats');
        if (!container) return;
        
        const stats = this.calculateStatistics();
        
        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">🔔</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.total}</div>
                        <div class="stat-label">إجمالي التنبيهات</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📝</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.exams}</div>
                        <div class="stat-label">تنبيهات الامتحانات</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📢</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.announcements}</div>
                        <div class="stat-label">الإعلانات</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">⚠️</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.urgent}</div>
                        <div class="stat-label">التنبيهات العاجلة</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📅</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.recent}</div>
                        <div class="stat-label">هذا الأسبوع</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">🏛️</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.departments}</div>
                        <div class="stat-label">الأقسام النشطة</div>
                    </div>
                </div>
            </div>
        `;
    }

    // Calculate statistics
    calculateStatistics() {
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        return {
            total: this.alerts.length,
            exams: this.alerts.filter(a => a.type === 'exam').length,
            announcements: this.alerts.filter(a => a.type === 'announcement').length,
            urgent: this.alerts.filter(a => a.type === 'urgent').length,
            recent: this.alerts.filter(a => new Date(a.date) >= weekAgo).length,
            departments: new Set(this.alerts.map(a => a.department)).size
        };
    }

    // Apply filters
    applyFilters() {
        let filtered = [...this.alerts];
        
        // Department filter
        if (this.currentDepartment) {
            filtered = filtered.filter(alert => alert.department === this.currentDepartment);
        }
        
        // Year filter
        if (this.currentYear) {
            filtered = filtered.filter(alert => alert.year === this.currentYear);
        }
        
        // Type filter
        if (this.currentType) {
            filtered = filtered.filter(alert => alert.type === this.currentType);
        }
        
        // Date range filter
        if (this.currentDateRange) {
            filtered = this.filterByDateRange(filtered, this.currentDateRange);
        }
        
        // Search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(alert =>
                alert.title.toLowerCase().includes(query) ||
                alert.description.toLowerCase().includes(query) ||
                alert.subject_ar.toLowerCase().includes(query) ||
                alert.subject_en.toLowerCase().includes(query) ||
                alert.departmentName.toLowerCase().includes(query)
            );
        }
        
        // Apply sorting
        this.applySorting(filtered);
        
        this.filteredAlerts = filtered;
        this.renderAlerts();
        this.updateResultsCount();
    }

    // Filter by date range
    filterByDateRange(alerts, range) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        switch (range) {
            case 'today':
                return alerts.filter(alert => {
                    const alertDate = new Date(alert.date);
                    return alertDate >= today && alertDate < new Date(today.getTime() + 24 * 60 * 60 * 1000);
                });
                
            case 'week':
                const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
                return alerts.filter(alert => new Date(alert.date) >= weekAgo);
                
            case 'month':
                const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
                return alerts.filter(alert => new Date(alert.date) >= monthAgo);
                
            case 'semester':
                // Assume semester started 4 months ago
                const semesterStart = new Date(today.getFullYear(), today.getMonth() - 4, 1);
                return alerts.filter(alert => new Date(alert.date) >= semesterStart);
                
            default:
                return alerts;
        }
    }

    // Apply sorting
    applySorting(alerts) {
        alerts.sort((a, b) => {
            let comparison = 0;
            
            switch (this.sortBy) {
                case 'date':
                    comparison = new Date(a.date) - new Date(b.date);
                    break;
                case 'title':
                    comparison = a.title.localeCompare(b.title, 'ar');
                    break;
                case 'type':
                    comparison = a.type.localeCompare(b.type);
                    break;
                case 'department':
                    comparison = a.departmentName.localeCompare(b.departmentName, 'ar');
                    break;
            }
            
            return this.sortOrder === 'desc' ? -comparison : comparison;
        });
    }

    // Render alerts
    renderAlerts() {
        const container = document.getElementById('alertsList');
        if (!container) return;
        
        if (this.filteredAlerts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔔</div>
                    <h3>لا توجد تنبيهات</h3>
                    <p>لم يتم العثور على تنبيهات تطابق معايير البحث</p>
                    <div class="empty-state-actions">
                        <button class="btn btn-outline" onclick="window.alertsPage.clearFilters()">
                            إلغاء التصفية
                        </button>
                        <a href="departments.html" class="btn btn-primary">
                            تصفح الأقسام
                        </a>
                    </div>
                </div>
            `;
            return;
        }
        
        // Group alerts by type for better organization
        const alertsByType = this.groupAlertsByType(this.filteredAlerts);
        
        let html = '<div class="alerts-content">';
        
        // Render urgent alerts first if any
        if (alertsByType.urgent && alertsByType.urgent.length > 0) {
            html += this.renderAlertTypeSection('urgent', 'التنبيهات العاجلة', alertsByType.urgent);
        }
        
        // Render other types
        const typeOrder = ['exam', 'assignment', 'announcement', 'schedule', 'info'];
        const typeLabels = {
            exam: 'امتحانات',
            assignment: 'تكليفات وواجبات',
            announcement: 'إعلانات',
            schedule: 'جداول دراسية',
            info: 'معلومات عامة'
        };
        
        typeOrder.forEach(type => {
            if (alertsByType[type] && alertsByType[type].length > 0) {
                html += this.renderAlertTypeSection(type, typeLabels[type], alertsByType[type]);
            }
        });
        
        html += '</div>';
        
        container.innerHTML = html;
        
        // Apply department colors
        this.applyDepartmentColors();
    }

    // Group alerts by type
    groupAlertsByType(alerts) {
        const grouped = {};
        alerts.forEach(alert => {
            if (!grouped[alert.type]) {
                grouped[alert.type] = [];
            }
            grouped[alert.type].push(alert);
        });
        return grouped;
    }

    // Render alert type section
    renderAlertTypeSection(type, label, alerts) {
        return `
            <div class="alert-type-section" data-type="${type}">
                <div class="section-header">
                    <h3 class="section-title">
                        <span class="section-icon">${this.getAlertIcon(type)}</span>
                        ${label}
                        <span class="section-count">(${alerts.length})</span>
                    </h3>
                </div>
                
                <div class="alerts-grid">
                    ${alerts.map(alert => this.renderAlertCard(alert)).join('')}
                </div>
            </div>
        `;
    }

    // Render individual alert card
    renderAlertCard(alert) {
        const isUrgent = alert.type === 'urgent';
        const hasDeadline = alert.deadline && new Date(alert.deadline) > new Date();
        const isExpired = alert.deadline && new Date(alert.deadline) < new Date();
        
        return `
            <div class="alert-card alert-${alert.type} ${isUrgent ? 'urgent' : ''} ${isExpired ? 'expired' : ''}" 
                 data-dept="${alert.department}" 
                 data-type="${alert.type}">
                
                <div class="alert-header">
                    <div class="alert-type-badge">
                        <span class="type-icon">${this.getAlertIcon(alert.type)}</span>
                        <span class="type-label">${this.getAlertTypeLabel(alert.type)}</span>
                    </div>
                    
                    <div class="alert-date">
                        ${window.utils.formatDate(alert.date)}
                    </div>
                </div>
                
                <div class="alert-content">
                    <h4 class="alert-title">${alert.title}</h4>
                    
                    <div class="alert-meta">
                        <div class="meta-item">
                            <span class="meta-icon">🏛️</span>
                            <span class="meta-value">${alert.departmentName}</span>
                        </div>
                        
                        <div class="meta-item">
                            <span class="meta-icon">📚</span>
                            <span class="meta-value">${alert.subject_ar}</span>
                        </div>
                        
                        <div class="meta-item">
                            <span class="meta-icon">📅</span>
                            <span class="meta-value">السنة ${alert.year}</span>
                        </div>
                    </div>
                    
                    <div class="alert-description">
                        <p>${alert.description}</p>
                    </div>
                    
                    ${alert.details ? `
                        <div class="alert-details">
                            <h5>التفاصيل:</h5>
                            <p>${alert.details}</p>
                        </div>
                    ` : ''}
                    
                    ${alert.deadline ? `
                        <div class="alert-deadline ${isExpired ? 'expired' : hasDeadline ? 'active' : ''}">
                            <div class="deadline-label">
                                ${isExpired ? '⏰ انتهى الموعد النهائي:' : '⏰ الموعد النهائي:'}
                            </div>
                            <div class="deadline-date">
                                ${window.utils.formatDate(alert.deadline)}
                            </div>
                            ${hasDeadline ? `
                                <div class="deadline-remaining">
                                    (${this.getTimeRemaining(alert.deadline)})
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                    
                    ${alert.location ? `
                        <div class="alert-location">
                            <span class="location-icon">📍</span>
                            <span class="location-text">${alert.location}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="alert-actions">
                    <a href="department.html?slug=${alert.department}#alerts" 
                       class="btn btn-outline btn-sm">
                        تنبيهات القسم
                    </a>
                    
                    ${alert.type === 'exam' ? `
                        <a href="year.html?slug=${alert.department}&year=${alert.year}" 
                           class="btn btn-primary btn-sm">
                            المنهج الدراسي
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // Get alert icon
    getAlertIcon(type) {
        const icons = {
            exam: '📝',
            assignment: '📋',
            announcement: '📢',
            schedule: '📅',
            urgent: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || icons.info;
    }

    // Get alert type label
    getAlertTypeLabel(type) {
        const labels = {
            exam: 'امتحان',
            assignment: 'تكليف',
            announcement: 'إعلان',
            schedule: 'جدول',
            urgent: 'عاجل',
            info: 'معلومة'
        };
        return labels[type] || 'تنبيه';
    }

    // Get time remaining until deadline
    getTimeRemaining(deadline) {
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const timeDiff = deadlineDate - now;
        
        if (timeDiff <= 0) return 'انتهى الموعد';
        
        const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (days > 0) {
            return `${days} يوم متبقي`;
        } else if (hours > 0) {
            return `${hours} ساعة متبقية`;
        } else {
            const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
            return `${minutes} دقيقة متبقية`;
        }
    }

    // Apply department colors to cards
    applyDepartmentColors() {
        this.departments.forEach(dept => {
            const cards = document.querySelectorAll(`[data-dept="${dept.slug}"]`);
            cards.forEach(card => {
                window.utils.applyDepartmentColors(card, dept, 'border');
            });
        });
    }

    // Update results count
    updateResultsCount() {
        const countElement = document.getElementById('resultsCount');
        if (countElement) {
            const total = this.alerts.length;
            const filtered = this.filteredAlerts.length;
            
            if (filtered !== total) {
                countElement.textContent = `${filtered} من ${total} تنبيه`;
            } else {
                countElement.textContent = `${total} تنبيه`;
            }
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Filter changes
        document.addEventListener('change', (e) => {
            if (e.target.id === 'departmentFilter') {
                this.currentDepartment = e.target.value || null;
                this.updateURL();
                this.applyFilters();
            }
            
            if (e.target.id === 'yearFilter') {
                this.currentYear = e.target.value ? parseInt(e.target.value) : null;
                this.updateURL();
                this.applyFilters();
            }
            
            if (e.target.id === 'typeFilter') {
                this.currentType = e.target.value || null;
                this.updateURL();
                this.applyFilters();
            }
            
            if (e.target.id === 'dateRangeFilter') {
                this.currentDateRange = e.target.value || null;
                this.applyFilters();
            }
            
            if (e.target.id === 'sortSelect') {
                const [sortBy, sortOrder] = e.target.value.split('-');
                this.sortBy = sortBy;
                this.sortOrder = sortOrder;
                this.applyFilters();
            }
        });
        
        // Search input
        const searchInput = document.getElementById('alertsSearch');
        if (searchInput) {
            searchInput.addEventListener('input', 
                window.utils.debounce((e) => this.handleSearch(e.target.value), 300)
            );
        }
        
        // Handle browser back/forward
        window.addEventListener('popstate', () => {
            this.handleURLChange();
        });
    }

    // Handle search
    handleSearch(query) {
        this.searchQuery = query;
        this.renderFilters();
        this.applyFilters();
    }

    // Perform search (for button click)
    performSearch() {
        const searchInput = document.getElementById('alertsSearch');
        if (searchInput) {
            this.handleSearch(searchInput.value);
        }
    }

    // Clear search
    clearSearch() {
        this.searchQuery = '';
        const searchInput = document.getElementById('alertsSearch');
        if (searchInput) {
            searchInput.value = '';
        }
        this.renderFilters();
        this.applyFilters();
    }

    // Clear all filters
    clearFilters() {
        this.currentDepartment = null;
        this.currentYear = null;
        this.currentType = null;
        this.currentDateRange = null;
        this.searchQuery = '';
        
        this.updateURL();
        this.renderFilters();
        this.applyFilters();
    }

    // Update URL with current filters
    updateURL() {
        const url = new URL(window.location);
        
        if (this.currentDepartment) {
            url.searchParams.set('slug', this.currentDepartment);
        } else {
            url.searchParams.delete('slug');
        }
        
        if (this.currentYear) {
            url.searchParams.set('year', this.currentYear);
        } else {
            url.searchParams.delete('year');
        }
        
        if (this.currentType) {
            url.searchParams.set('type', this.currentType);
        } else {
            url.searchParams.delete('type');
        }
        
        window.history.pushState({}, '', url);
    }

    // Handle URL parameter changes
    handleURLChange() {
        const deptSlug = window.utils.getURLParam('slug');
        const year = window.utils.getURLParam('year');
        const type = window.utils.getURLParam('type');
        
        this.currentDepartment = deptSlug || null;
        this.currentYear = year ? parseInt(year) : null;
        this.currentType = type || null;
        
        this.renderFilters();
        this.applyFilters();
    }

    // Show error message
    showError(message) {
        const main = document.querySelector('main');
        if (main) {
            main.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <h2>حدث خطأ</h2>
                    <p>${message}</p>
                    <div class="error-actions">
                        <button class="btn btn-primary" onclick="window.location.href='index.html'">
                            العودة للرئيسية
                        </button>
                        <button class="btn btn-outline" onclick="window.location.reload()">
                            إعادة المحاولة
                        </button>
                    </div>
                </div>
            `;
        }
    }

    // Export alerts data
    exportAlerts() {
        const data = {
            alerts: this.filteredAlerts,
            filters: {
                department: this.currentDepartment,
                year: this.currentYear,
                type: this.currentType,
                dateRange: this.currentDateRange,
                search: this.searchQuery
            },
            statistics: this.calculateStatistics(),
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `alerts-${this.currentDepartment || 'all'}-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Print alerts
    printAlerts() {
        const printContent = this.generatePrintContent();
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>التنبيهات والإعلانات - اتحاد طلاب هندسة الزقازيق</title>
                <style>
                    body { font-family: 'Cairo', sans-serif; direction: rtl; margin: 20px; }
                    .alert { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; page-break-inside: avoid; }
                    .alert-header { margin-bottom: 10px; }
                    .alert-title { font-weight: bold; font-size: 16px; }
                    .alert-meta { font-size: 12px; color: #666; margin: 5px 0; }
                    .alert-description { margin: 10px 0; }
                    .urgent { border-color: #f00; background: #fff0f0; }
                    @media print { .no-print { display: none; } }
                </style>
            </head>
            <body>
                ${printContent}
                <script>window.print();</script>
            </body>
            </html>
        `);
        
        printWindow.document.close();
    }

    // Generate print content
    generatePrintContent() {
        return `
            <h1>التنبيهات والإعلانات</h1>
            <h2>اتحاد طلاب هندسة الزقازيق</h2>
            <p>تاريخ الطباعة: ${window.utils.formatDate(new Date())}</p>
            <p>عدد التنبيهات: ${this.filteredAlerts.length}</p>
            
            ${this.filteredAlerts.map(alert => `
                <div class="alert ${alert.type === 'urgent' ? 'urgent' : ''}">
                    <div class="alert-header">
                        <div class="alert-title">${alert.title}</div>
                        <div class="alert-meta">
                            ${alert.departmentName} • ${alert.subject_ar} • السنة ${alert.year} • 
                            ${window.utils.formatDate(alert.date)}
                            ${alert.deadline ? ` • الموعد النهائي: ${window.utils.formatDate(alert.deadline)}` : ''}
                        </div>
                    </div>
                    <div class="alert-description">${alert.description}</div>
                    ${alert.details ? `<div class="alert-details"><strong>التفاصيل:</strong> ${alert.details}</div>` : ''}
                </div>
            `).join('')}
        `;
    }

    // Mark alert as read (for future implementation)
    markAsRead(alertId) {
        // This could be implemented with local storage or a backend API
        console.log('Mark alert as read:', alertId);
    }

    // Subscribe to department alerts (for future implementation)
    subscribeToAlerts(department) {
        // This could be implemented with notifications or email subscription
        console.log('Subscribe to alerts for:', department);
    }
}

// Initialize alerts page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on alerts page
    if (document.body.classList.contains('page-alerts')) {
        window.alertsPage = new AlertsPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AlertsPage;
}