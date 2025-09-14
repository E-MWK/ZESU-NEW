// Individual department page functionality for ZESU website
class DepartmentPage {
    constructor() {
        this.department = null;
        this.curricula = null;
        this.bulletins = [];
        this.alerts = [];
        this.currentYear = 1;
        this.currentSemester = 1;
        this.currentView = 'overview';
        this.isLoading = false;
        
        this.init();
    }

    // Initialize department page
    async init() {
        // Wait for utils to be available
        if (typeof window.utils === 'undefined') {
            setTimeout(() => this.init(), 100);
            return;
        }
        
        try {
            this.isLoading = true;
            window.utils.showLoading();
            
            // Get department slug from URL
            const deptSlug = window.utils.getURLParam('slug');
            if (!deptSlug) {
                this.showError('لم يتم تحديد القسم');
                return;
            }
            
            // Load department data
            await this.loadDepartmentData(deptSlug);
            
            // Setup page
            this.renderDepartmentHeader();
            this.setupNavigation();
            this.renderOverview();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Handle initial view from URL hash
            this.handleViewFromHash();
            
        } catch (error) {
            console.error('Error initializing department page:', error);
            this.showError('حدث خطأ في تحميل بيانات القسم');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load all department data
    async loadDepartmentData(deptSlug) {
        // Load department info
        this.department = await window.utils.getDepartment(deptSlug);
        if (!this.department) {
            throw new Error('Department not found');
        }
        
        // Apply department colors to page
        window.utils.applyDepartmentColors(document.body, this.department);
        
        // Load curricula
        const allCurricula = await window.utils.loadCurricula();
        this.curricula = allCurricula?.[deptSlug];
        
        // Load bulletins (recent weeks)
        await this.loadBulletins(deptSlug);
        
        // Load alerts
        await this.loadAlerts(deptSlug);
        
        // Update page title
        document.title = `${this.department.name} - اتحاد طلاب هندسة الزقازيق`;
    }

    // Load bulletins for department
    async loadBulletins(deptSlug) {
        this.bulletins = [];
        
        // Load from multiple weeks and years
        for (let year = 1; year <= 2; year++) {
            for (let semester = 1; semester <= 2; semester++) {
                for (let week = 1; week <= 15; week++) {
                    try {
                        const weekBulletin = await window.utils.loadWeekBulletin(deptSlug, year, semester, week);
                        if (weekBulletin && Array.isArray(weekBulletin)) {
                            weekBulletin.forEach(item => {
                                this.bulletins.push({
                                    ...item,
                                    year,
                                    semester,
                                    week
                                });
                            });
                        }
                    } catch (error) {
                        // Skip missing files
                    }
                }
            }
        }
        
        // Sort by week (latest first)
        this.bulletins.sort((a, b) => {
            if (a.year !== b.year) return b.year - a.year;
            if (a.semester !== b.semester) return b.semester - a.semester;
            return b.week - a.week;
        });
    }

    // Load alerts for department
    async loadAlerts(deptSlug) {
        this.alerts = [];
        
        for (let year = 1; year <= 2; year++) {
            try {
                const yearAlerts = await window.utils.loadAlerts(deptSlug, year);
                if (yearAlerts && Array.isArray(yearAlerts)) {
                    yearAlerts.forEach(alert => {
                        this.alerts.push({
                            ...alert,
                            year
                        });
                    });
                }
            } catch (error) {
                // Skip missing files
            }
        }
        
        // Sort by date (latest first)
        this.alerts.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Render department header
    renderDepartmentHeader() {
        const header = document.getElementById('departmentHeader');
        if (!header) return;
        
        const stats = this.getDepartmentStatistics();
        
        header.innerHTML = `
            <div class="department-hero">
                <div class="department-hero-content">
                    <div class="department-icon-large">
                        ${this.department.icon || '🏛️'}
                    </div>
                    <div class="department-info">
                        <h1 class="department-title">${this.department.name}</h1>
                        <p class="department-subtitle">${this.department.nameEn}</p>
                        ${this.department.description_ar ? `
                            <p class="department-description">${this.department.description_ar}</p>
                        ` : ''}
                    </div>
                </div>
                
                <div class="department-stats">
                    <div class="stat-item">
                        <span class="stat-icon">📚</span>
                        <span class="stat-value">${stats.totalSubjects}</span>
                        <span class="stat-label">مادة دراسية</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">📋</span>
                        <span class="stat-value">${stats.totalBulletins}</span>
                        <span class="stat-label">نشرة أسبوعية</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">🔔</span>
                        <span class="stat-value">${stats.totalAlerts}</span>
                        <span class="stat-label">تنبيه وإعلان</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">📅</span>
                        <span class="stat-value">${stats.activeWeeks}</span>
                        <span class="stat-label">أسبوع نشط</span>
                    </div>
                </div>
            </div>
        `;
    }

    // Setup navigation tabs
    setupNavigation() {
        const nav = document.getElementById('departmentNav');
        if (!nav) return;
        
        const tabs = [
            { key: 'overview', label: 'نظرة عامة', icon: '📊' },
            { key: 'curricula', label: 'المناهج الدراسية', icon: '📚' },
            { key: 'bulletins', label: 'النشرات الأسبوعية', icon: '📋' },
            { key: 'alerts', label: 'التنبيهات والإعلانات', icon: '🔔' }
        ];
        
        const html = tabs.map(tab => `
            <button class="nav-tab ${tab.key === this.currentView ? 'active' : ''}" 
                    data-view="${tab.key}">
                <span class="tab-icon">${tab.icon}</span>
                <span class="tab-label">${tab.label}</span>
            </button>
        `).join('');
        
        nav.innerHTML = html;
    }

    // Render overview section
    renderOverview() {
        const container = document.getElementById('departmentContent');
        if (!container) return;
        
        const stats = this.getDepartmentStatistics();
        const recentBulletins = this.bulletins.slice(0, 5);
        const recentAlerts = this.alerts.slice(0, 3);
        
        container.innerHTML = `
            <div class="overview-content">
                <div class="overview-section">
                    <h2>المناهج الدراسية</h2>
                    ${this.renderCurriculaSummary()}
                </div>
                
                <div class="overview-section">
                    <h2>النشرات الأسبوعية الحديثة</h2>
                    ${recentBulletins.length > 0 ? this.renderBulletinsList(recentBulletins, true) : `
                        <div class="empty-state">
                            <p>لا توجد نشرات أسبوعية متوفرة حالياً</p>
                        </div>
                    `}
                </div>
                
                <div class="overview-section">
                    <h2>التنبيهات والإعلانات الحديثة</h2>
                    ${recentAlerts.length > 0 ? this.renderAlertsList(recentAlerts, true) : `
                        <div class="empty-state">
                            <p>لا توجد تنبيهات متوفرة حالياً</p>
                        </div>
                    `}
                </div>
                
                <div class="overview-section">
                    <h2>روابط سريعة</h2>
                    <div class="quick-links">
                        <a href="year.html?slug=${this.department.slug}&year=1" class="quick-link">
                            <span class="link-icon">📚</span>
                            <span class="link-label">السنة الأولى</span>
                        </a>
                        <a href="year.html?slug=${this.department.slug}&year=2" class="quick-link">
                            <span class="link-icon">📚</span>
                            <span class="link-label">السنة الثانية</span>
                        </a>
                        <a href="curricula.html#${this.department.slug}" class="quick-link">
                            <span class="link-icon">📋</span>
                            <span class="link-label">جميع المناهج</span>
                        </a>
                        <a href="alerts.html?slug=${this.department.slug}" class="quick-link">
                            <span class="link-icon">🔔</span>
                            <span class="link-label">جميع التنبيهات</span>
                        </a>
                    </div>
                </div>
            </div>
        `;
    }

    // Render curricula summary
    renderCurriculaSummary() {
        if (!this.curricula) {
            return '<p class="text-muted">لا توجد مناهج متوفرة</p>';
        }
        
        let html = '<div class="curricula-summary">';
        
        // For prep department
        if (this.department.slug === 'prep') {
            const semester1 = this.curricula.semester_1 || [];
            const semester2 = this.curricula.semester_2 || [];
            
            html += `
                <div class="year-summary">
                    <h3>السنة الإعدادية</h3>
                    <div class="semesters-grid">
                        <div class="semester-card">
                            <h4>الفصل الدراسي الأول</h4>
                            <p>${semester1.length} مادة</p>
                            <a href="year.html?slug=${this.department.slug}&year=1&sem=1" class="btn btn-sm">
                                عرض المواد
                            </a>
                        </div>
                        <div class="semester-card">
                            <h4>الفصل الدراسي الثاني</h4>
                            <p>${semester2.length} مادة</p>
                            <a href="year.html?slug=${this.department.slug}&year=1&sem=2" class="btn btn-sm">
                                عرض المواد
                            </a>
                        </div>
                    </div>
                </div>
            `;
        } else {
            // For other departments
            [1, 2].forEach(year => {
                const yearData = this.curricula[`year_${year}`];
                if (yearData) {
                    const sem1 = yearData.semester_1 || [];
                    const sem2 = yearData.semester_2 || [];
                    
                    html += `
                        <div class="year-summary">
                            <h3>السنة ${year === 1 ? 'الأولى' : 'الثانية'}</h3>
                            <div class="semesters-grid">
                                <div class="semester-card">
                                    <h4>الفصل الدراسي الأول</h4>
                                    <p>${sem1.length} مادة</p>
                                    <a href="year.html?slug=${this.department.slug}&year=${year}&sem=1" class="btn btn-sm">
                                        عرض المواد
                                    </a>
                                </div>
                                <div class="semester-card">
                                    <h4>الفصل الدراسي الثاني</h4>
                                    <p>${sem2.length} مادة</p>
                                    <a href="year.html?slug=${this.department.slug}&year=${year}&sem=2" class="btn btn-sm">
                                        عرض المواد
                                    </a>
                                </div>
                            </div>
                        </div>
                    `;
                }
            });
        }
        
        html += '</div>';
        return html;
    }

    // Render full curricula view
    renderCurricula() {
        const container = document.getElementById('departmentContent');
        if (!container) return;
        
        if (!this.curricula) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <h3>لا توجد مناهج متوفرة</h3>
                    <p>لم يتم رفع المناهج الدراسية لهذا القسم بعد</p>
                </div>
            `;
            return;
        }
        
        let html = '<div class="curricula-content">';
        
        // Year and semester selector
        html += this.renderYearSelector();
        
        // Current curricula
        html += this.renderCurrentCurricula();
        
        html += '</div>';
        
        container.innerHTML = html;
    }

    // Render year selector
    renderYearSelector() {
        if (this.department.slug === 'prep') {
            return `
                <div class="curricula-filters">
                    <div class="semester-selector">
                        <button class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}" 
                                data-semester="1">
                            الفصل الأول
                        </button>
                        <button class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}" 
                                data-semester="2">
                            الفصل الثاني
                        </button>
                    </div>
                </div>
            `;
        }
        
        return `
            <div class="curricula-filters">
                <div class="year-selector">
                    <button class="selector-btn ${this.currentYear === 1 ? 'active' : ''}" 
                            data-year="1">
                        السنة الأولى
                    </button>
                    <button class="selector-btn ${this.currentYear === 2 ? 'active' : ''}" 
                            data-year="2">
                        السنة الثانية
                    </button>
                </div>
                <div class="semester-selector">
                    <button class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}" 
                            data-semester="1">
                        الفصل الأول
                    </button>
                    <button class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}" 
                            data-semester="2">
                        الفصل الثاني
                    </button>
                </div>
            </div>
        `;
    }

    // Render current curricula based on selection
    renderCurrentCurricula() {
        let subjects = [];
        
        if (this.department.slug === 'prep') {
            subjects = this.curricula[`semester_${this.currentSemester}`] || [];
        } else {
            const yearData = this.curricula[`year_${this.currentYear}`];
            subjects = yearData?.[`semester_${this.currentSemester}`] || [];
        }
        
        if (subjects.length === 0) {
            return `
                <div class="empty-state">
                    <p>لا توجد مواد متوفرة لهذا الفصل</p>
                </div>
            `;
        }
        
        return `
            <div class="subjects-grid">
                ${subjects.map(subject => `
                    <div class="subject-card">
                        <div class="subject-header">
                            <h4 class="subject-name">${subject.ar}</h4>
                            <p class="subject-name-en">${subject.en}</p>
                        </div>
                        <div class="subject-details">
                            <div class="subject-meta">
                                <span class="subject-hours">
                                    <strong>الساعات المعتمدة:</strong> ${subject.credit_hours || 'غير محدد'}
                                </span>
                                ${subject.prerequisite ? `
                                    <span class="subject-prerequisite">
                                        <strong>المتطلب السابق:</strong> ${subject.prerequisite}
                                    </span>
                                ` : ''}
                            </div>
                            ${subject.description ? `
                                <p class="subject-description">${subject.description}</p>
                            ` : ''}
                        </div>
                        <div class="subject-actions">
                            <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&subject=${encodeURIComponent(subject.ar)}" 
                               class="btn btn-sm">
                                النشرات الأسبوعية
                            </a>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Render bulletins view
    renderBulletins() {
        const container = document.getElementById('departmentContent');
        if (!container) return;
        
        if (this.bulletins.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>لا توجد نشرات أسبوعية</h3>
                    <p>لم يتم رفع نشرات أسبوعية لهذا القسم بعد</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="bulletins-content">
                <div class="bulletins-header">
                    <h2>النشرات الأسبوعية</h2>
                    <div class="bulletins-controls">
                        <select id="bulletinYearFilter">
                            <option value="">جميع السنوات</option>
                            <option value="1">السنة الأولى</option>
                            <option value="2">السنة الثانية</option>
                        </select>
                        <select id="bulletinSemesterFilter">
                            <option value="">جميع الفصول</option>
                            <option value="1">الفصل الأول</option>
                            <option value="2">الفصل الثاني</option>
                        </select>
                    </div>
                </div>
                
                <div id="bulletinsList">
                    ${this.renderBulletinsList(this.bulletins)}
                </div>
            </div>
        `;
        
        // Setup filter listeners
        this.setupBulletinFilters();
    }

    // Render bulletins list
    renderBulletinsList(bulletins, isPreview = false) {
        return `
            <div class="bulletins-list">
                ${bulletins.map(bulletin => `
                    <div class="bulletin-item">
                        <div class="bulletin-header">
                            <div class="bulletin-subject">
                                <h4>${bulletin.subject}</h4>
                                <p class="bulletin-subject-en">${bulletin.subjectEn}</p>
                            </div>
                            <div class="bulletin-meta">
                                <span class="bulletin-week">الأسبوع ${bulletin.week}</span>
                                <span class="bulletin-semester">السنة ${bulletin.year} - الفصل ${bulletin.semester}</span>
                            </div>
                        </div>
                        
                        ${bulletin.topics ? `
                            <div class="bulletin-content">
                                <strong>الموضوعات:</strong> ${bulletin.topics}
                            </div>
                        ` : ''}
                        
                        ${bulletin.resources ? `
                            <div class="bulletin-resources">
                                <strong>المصادر:</strong> ${bulletin.resources}
                            </div>
                        ` : ''}
                        
                        <div class="bulletin-actions">
                            <a href="week.html?slug=${this.department.slug}&year=${bulletin.year}&sem=${bulletin.semester}&week=${bulletin.week}" 
                               class="btn btn-primary btn-sm">
                                عرض التفاصيل
                            </a>
                        </div>
                    </div>
                `).join('')}
                
                ${isPreview && bulletins.length >= 5 ? `
                    <div class="view-all-link">
                        <a href="#" class="btn btn-outline" onclick="window.departmentPage.setView('bulletins')">
                            عرض جميع النشرات
                        </a>
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Render alerts view
    renderAlerts() {
        const container = document.getElementById('departmentContent');
        if (!container) return;
        
        if (this.alerts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔔</div>
                    <h3>لا توجد تنبيهات</h3>
                    <p>لا توجد تنبيهات أو إعلانات متوفرة لهذا القسم</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="alerts-content">
                <div class="alerts-header">
                    <h2>التنبيهات والإعلانات</h2>
                    <div class="alerts-controls">
                        <select id="alertTypeFilter">
                            <option value="">جميع الأنواع</option>
                            <option value="exam">امتحانات</option>
                            <option value="assignment">تكليفات</option>
                            <option value="announcement">إعلانات</option>
                            <option value="schedule">جداول</option>
                            <option value="urgent">عاجل</option>
                        </select>
                        <select id="alertYearFilter">
                            <option value="">جميع السنوات</option>
                            <option value="1">السنة الأولى</option>
                            <option value="2">السنة الثانية</option>
                        </select>
                    </div>
                </div>
                
                <div id="alertsList">
                    ${this.renderAlertsList(this.alerts)}
                </div>
            </div>
        `;
        
        // Setup filter listeners
        this.setupAlertFilters();
    }

    // Render alerts list
    renderAlertsList(alerts, isPreview = false) {
        return `
            <div class="alerts-list">
                ${alerts.map(alert => `
                    <div class="alert-item alert-${alert.type}">
                        <div class="alert-header">
                            <div class="alert-type-icon">
                                ${this.getAlertIcon(alert.type)}
                            </div>
                            <div class="alert-info">
                                <h4 class="alert-title">${alert.title}</h4>
                                <div class="alert-meta">
                                    <span class="alert-subject">${alert.subject_ar}</span>
                                    <span class="alert-date">${window.utils.formatDate(alert.date)}</span>
                                    <span class="alert-year">السنة ${alert.year}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="alert-content">
                            <p>${alert.description}</p>
                        </div>
                        
                        ${alert.details ? `
                            <div class="alert-details">
                                <h5>التفاصيل:</h5>
                                <p>${alert.details}</p>
                            </div>
                        ` : ''}
                        
                        ${alert.deadline ? `
                            <div class="alert-deadline">
                                <strong>الموعد النهائي:</strong> ${window.utils.formatDate(alert.deadline)}
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
                
                ${isPreview && alerts.length >= 3 ? `
                    <div class="view-all-link">
                        <a href="#" class="btn btn-outline" onclick="window.departmentPage.setView('alerts')">
                            عرض جميع التنبيهات
                        </a>
                    </div>
                ` : ''}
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

    // Setup bulletin filters
    setupBulletinFilters() {
        const yearFilter = document.getElementById('bulletinYearFilter');
        const semesterFilter = document.getElementById('bulletinSemesterFilter');
        
        if (yearFilter) {
            yearFilter.addEventListener('change', () => this.filterBulletins());
        }
        
        if (semesterFilter) {
            semesterFilter.addEventListener('change', () => this.filterBulletins());
        }
    }

    // Setup alert filters
    setupAlertFilters() {
        const typeFilter = document.getElementById('alertTypeFilter');
        const yearFilter = document.getElementById('alertYearFilter');
        
        if (typeFilter) {
            typeFilter.addEventListener('change', () => this.filterAlerts());
        }
        
        if (yearFilter) {
            yearFilter.addEventListener('change', () => this.filterAlerts());
        }
    }

    // Filter bulletins
    filterBulletins() {
        const yearFilter = document.getElementById('bulletinYearFilter');
        const semesterFilter = document.getElementById('bulletinSemesterFilter');
        
        let filtered = [...this.bulletins];
        
        if (yearFilter && yearFilter.value) {
            filtered = filtered.filter(b => b.year == yearFilter.value);
        }
        
        if (semesterFilter && semesterFilter.value) {
            filtered = filtered.filter(b => b.semester == semesterFilter.value);
        }
        
        const container = document.getElementById('bulletinsList');
        if (container) {
            container.innerHTML = this.renderBulletinsList(filtered);
        }
    }

    // Filter alerts
    filterAlerts() {
        const typeFilter = document.getElementById('alertTypeFilter');
        const yearFilter = document.getElementById('alertYearFilter');
        
        let filtered = [...this.alerts];
        
        if (typeFilter && typeFilter.value) {
            filtered = filtered.filter(a => a.type === typeFilter.value);
        }
        
        if (yearFilter && yearFilter.value) {
            filtered = filtered.filter(a => a.year == yearFilter.value);
        }
        
        const container = document.getElementById('alertsList');
        if (container) {
            container.innerHTML = this.renderAlertsList(filtered);
        }
    }

    // Get department statistics
    getDepartmentStatistics() {
        let totalSubjects = 0;
        
        if (this.curricula) {
            if (this.department.slug === 'prep') {
                totalSubjects = (this.curricula.semester_1?.length || 0) + (this.curricula.semester_2?.length || 0);
            } else {
                [1, 2].forEach(year => {
                    [1, 2].forEach(semester => {
                        const subjects = this.curricula[`year_${year}`]?.[`semester_${semester}`];
                        if (subjects) {
                            totalSubjects += subjects.length;
                        }
                    });
                });
            }
        }
        
        return {
            totalSubjects,
            totalBulletins: this.bulletins.length,
            totalAlerts: this.alerts.length,
            activeWeeks: new Set(this.bulletins.map(b => b.week)).size
        };
    }

    // Setup event listeners
    setupEventListeners() {
        // Navigation tabs
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('nav-tab') || e.target.closest('.nav-tab')) {
                const tab = e.target.closest('.nav-tab');
                const view = tab.dataset.view;
                this.setView(view);
            }
        });
        
        // Year/semester selectors
        document.addEventListener('click', (e) => {
            if (e.target.dataset.year) {
                this.currentYear = parseInt(e.target.dataset.year);
                this.updateSelectors();
                this.renderCurrentCurricula();
                this.updateContentArea();
            }
            
            if (e.target.dataset.semester) {
                this.currentSemester = parseInt(e.target.dataset.semester);
                this.updateSelectors();
                this.renderCurrentCurricula();
                this.updateContentArea();
            }
        });
        
        // Handle browser back/forward
        window.addEventListener('popstate', () => {
            this.handleViewFromHash();
        });
    }

    // Set current view
    setView(view) {
        this.currentView = view;
        
        // Update URL hash
        window.location.hash = view;
        
        // Update navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.view === view) {
                tab.classList.add('active');
            }
        });
        
        // Render content
        this.renderCurrentView();
    }

    // Render current view
    renderCurrentView() {
        switch (this.currentView) {
            case 'overview':
                this.renderOverview();
                break;
            case 'curricula':
                this.renderCurricula();
                break;
            case 'bulletins':
                this.renderBulletins();
                break;
            case 'alerts':
                this.renderAlerts();
                break;
        }
    }

    // Handle view from URL hash
    handleViewFromHash() {
        const hash = window.location.hash.slice(1);
        if (hash && ['overview', 'curricula', 'bulletins', 'alerts'].includes(hash)) {
            this.setView(hash);
        }
    }

    // Update selector buttons
    updateSelectors() {
        // Update year selectors
        document.querySelectorAll('[data-year]').forEach(btn => {
            btn.classList.remove('active');
            if (parseInt(btn.dataset.year) === this.currentYear) {
                btn.classList.add('active');
            }
        });
        
        // Update semester selectors
        document.querySelectorAll('[data-semester]').forEach(btn => {
            btn.classList.remove('active');
            if (parseInt(btn.dataset.semester) === this.currentSemester) {
                btn.classList.add('active');
            }
        });
    }

    // Update content area after selector change
    updateContentArea() {
        if (this.currentView === 'curricula') {
            const container = document.getElementById('departmentContent');
            if (container) {
                const curriculaContent = container.querySelector('#currentCurricula');
                if (curriculaContent) {
                    curriculaContent.innerHTML = this.renderCurrentCurricula();
                }
            }
        }
    }

    // Show error message
    showError(message) {
        const container = document.getElementById('departmentContent');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <h3>حدث خطأ</h3>
                    <p>${message}</p>
                    <div class="error-actions">
                        <button class="btn btn-primary" onclick="window.location.href='departments.html'">
                            العودة للأقسام
                        </button>
                        <button class="btn btn-outline" onclick="window.location.reload()">
                            إعادة المحاولة
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

// Initialize department page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on department page
    if (document.body.classList.contains('page-department')) {
        window.departmentPage = new DepartmentPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DepartmentPage;
}