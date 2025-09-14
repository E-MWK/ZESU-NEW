// Week view page functionality for ZESU website
class WeekPage {
    constructor() {
        this.department = null;
        this.weekBulletins = [];
        this.allSubjects = [];
        this.currentYear = 1;
        this.currentSemester = 1;
        this.currentWeek = 1;
        this.selectedSubject = null;
        this.totalWeeks = 15;
        this.isLoading = false;
        
        this.init();
    }

    // Initialize week page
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
            const year = parseInt(window.utils.getURLParam('year')) || 1;
            const semester = parseInt(window.utils.getURLParam('sem')) || 1;
            const week = parseInt(window.utils.getURLParam('week')) || 1;
            const subject = window.utils.getURLParam('subject');
            
            if (!deptSlug) {
                this.showError('لم يتم تحديد القسم');
                return;
            }
            
            this.currentYear = year;
            this.currentSemester = semester;
            this.currentWeek = week;
            this.selectedSubject = subject;
            
            // Load data
            await this.loadData(deptSlug);
            
            // Setup page
            this.setupBreadcrumbs();
            this.renderPageHeader();
            this.renderWeekNavigation();
            this.renderSubjectFilter();
            this.renderBulletins();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing week page:', error);
            this.showError('حدث خطأ في تحميل بيانات الأسبوع');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load all required data
    async loadData(deptSlug) {
        // Load department
        this.department = await window.utils.getDepartment(deptSlug);
        if (!this.department) {
            throw new Error('Department not found');
        }
        
        // Apply department colors
        window.utils.applyDepartmentColors(document.body, this.department);
        
        // Load week bulletins
        await this.loadWeekBulletins(deptSlug);
        
        // Load all subjects for filtering
        await this.loadAllSubjects(deptSlug);
        
        // Update page title
        document.title = `الأسبوع ${this.currentWeek} - ${this.department.name}`;
    }

    // Load bulletins for current week
    async loadWeekBulletins(deptSlug) {
        try {
            const bulletins = await window.utils.loadWeekBulletin(
                deptSlug, this.currentYear, this.currentSemester, this.currentWeek
            );
            
            this.weekBulletins = bulletins || [];
        } catch (error) {
            console.warn(`No bulletins found for week ${this.currentWeek}:`, error);
            this.weekBulletins = [];
        }
    }

    // Load all subjects for the current year/semester
    async loadAllSubjects(deptSlug) {
        try {
            const curricula = await window.utils.loadCurricula();
            if (!curricula || !curricula[deptSlug]) {
                this.allSubjects = [];
                return;
            }
            
            const deptCurricula = curricula[deptSlug];
            
            if (deptSlug === 'prep') {
                this.allSubjects = deptCurricula[`semester_${this.currentSemester}`] || [];
            } else {
                const yearData = deptCurricula[`year_${this.currentYear}`];
                this.allSubjects = yearData?.[`semester_${this.currentSemester}`] || [];
            }
        } catch (error) {
            console.error('Error loading subjects:', error);
            this.allSubjects = [];
        }
    }

    // Setup breadcrumbs
    setupBreadcrumbs() {
        const breadcrumbs = document.getElementById('breadcrumbs');
        if (!breadcrumbs) return;
        
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        
        breadcrumbs.innerHTML = `
            <a href="index.html">الرئيسية</a>
            <span class="breadcrumb-separator">←</span>
            <a href="departments.html">الأقسام</a>
            <span class="breadcrumb-separator">←</span>
            <a href="department.html?slug=${this.department.slug}">${this.department.name}</a>
            <span class="breadcrumb-separator">←</span>
            <a href="year.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}">
                السنة ${yearName} - الفصل ${this.currentSemester}
            </a>
            <span class="breadcrumb-separator">←</span>
            <span class="breadcrumb-current">الأسبوع ${this.currentWeek}</span>
        `;
    }

    // Render page header
    renderPageHeader() {
        const header = document.getElementById('pageHeader');
        if (!header) return;
        
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        
        header.innerHTML = `
            <div class="week-header">
                <div class="week-header-content">
                    <div class="week-info">
                        <h1 class="week-title">الأسبوع ${this.currentWeek}</h1>
                        <p class="week-subtitle">
                            ${this.department.name} • السنة ${yearName} • الفصل ${this.currentSemester}
                        </p>
                        <div class="week-meta">
                            <span class="meta-item">
                                <span class="meta-icon">📋</span>
                                ${this.weekBulletins.length} نشرة متوفرة
                            </span>
                            <span class="meta-item">
                                <span class="meta-icon">📚</span>
                                ${this.getUniqueSubjectsCount()} مادة
                            </span>
                            <span class="meta-item">
                                <span class="meta-icon">📅</span>
                                الأسبوع ${this.currentWeek} من ${this.totalWeeks}
                            </span>
                        </div>
                    </div>
                    
                    <div class="week-actions">
                        <button class="btn btn-outline" onclick="window.weekPage.exportWeekData()">
                            <span class="btn-icon">📥</span>
                            تصدير البيانات
                        </button>
                        <button class="btn btn-outline" onclick="window.weekPage.printWeek()">
                            <span class="btn-icon">🖨️</span>
                            طباعة
                        </button>
                    </div>
                </div>
                
                <div class="week-progress">
                    <div class="progress-info">
                        <span class="progress-label">تقدم الفصل الدراسي</span>
                        <span class="progress-value">${this.currentWeek}/${this.totalWeeks}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" 
                             style="width: ${(this.currentWeek / this.totalWeeks) * 100}%"></div>
                    </div>
                </div>
            </div>
        `;
    }

    // Render week navigation
    renderWeekNavigation() {
        const container = document.getElementById('weekNavigation');
        if (!container) return;
        
        container.innerHTML = `
            <div class="week-nav">
                <div class="week-nav-controls">
                    <button class="nav-btn nav-btn-prev ${this.currentWeek <= 1 ? 'disabled' : ''}" 
                            onclick="window.weekPage.navigateToWeek(${this.currentWeek - 1})"
                            ${this.currentWeek <= 1 ? 'disabled' : ''}>
                        <span class="nav-icon">←</span>
                        <span class="nav-label">الأسبوع السابق</span>
                    </button>
                    
                    <div class="current-week-info">
                        <span class="current-week-number">${this.currentWeek}</span>
                        <span class="current-week-label">الأسبوع الحالي</span>
                    </div>
                    
                    <button class="nav-btn nav-btn-next ${this.currentWeek >= this.totalWeeks ? 'disabled' : ''}" 
                            onclick="window.weekPage.navigateToWeek(${this.currentWeek + 1})"
                            ${this.currentWeek >= this.totalWeeks ? 'disabled' : ''}>
                        <span class="nav-label">الأسبوع التالي</span>
                        <span class="nav-icon">→</span>
                    </button>
                </div>
                
                <div class="week-selector">
                    <label for="weekSelect">الانتقال لأسبوع:</label>
                    <select id="weekSelect" onchange="window.weekPage.navigateToWeek(this.value)">
                        ${Array.from({length: this.totalWeeks}, (_, i) => i + 1).map(week => `
                            <option value="${week}" ${week === this.currentWeek ? 'selected' : ''}>
                                الأسبوع ${week}
                            </option>
                        `).join('')}
                    </select>
                </div>
            </div>
        `;
    }

    // Render subject filter
    renderSubjectFilter() {
        const container = document.getElementById('subjectFilter');
        if (!container) return;
        
        // Get unique subjects from bulletins and all subjects list
        const bulletinSubjects = [...new Set(this.weekBulletins.map(b => b.subject))];
        const allSubjectNames = this.allSubjects.map(s => s.ar);
        
        container.innerHTML = `
            <div class="subject-filter">
                <label for="subjectSelect">تصفية حسب المادة:</label>
                <select id="subjectSelect" onchange="window.weekPage.filterBySubject(this.value)">
                    <option value="">جميع المواد</option>
                    ${bulletinSubjects.map(subject => `
                        <option value="${subject}" ${subject === this.selectedSubject ? 'selected' : ''}>
                            ${subject}
                        </option>
                    `).join('')}
                </select>
                
                ${this.selectedSubject ? `
                    <button class="btn btn-sm btn-outline" onclick="window.weekPage.clearFilter()">
                        إلغاء التصفية
                    </button>
                ` : ''}
            </div>
        `;
    }

    // Render bulletins
    renderBulletins() {
        const container = document.getElementById('bulletinsContent');
        if (!container) return;
        
        let bulletinsToShow = this.weekBulletins;
        
        // Filter by selected subject
        if (this.selectedSubject) {
            bulletinsToShow = this.weekBulletins.filter(b => b.subject === this.selectedSubject);
        }
        
        if (bulletinsToShow.length === 0) {
            const message = this.selectedSubject ? 
                `لا توجد نشرات متوفرة لمادة ${this.selectedSubject} في هذا الأسبوع` :
                `لا توجد نشرات متوفرة للأسبوع ${this.currentWeek}`;
                
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>لا توجد نشرات</h3>
                    <p>${message}</p>
                    
                    <div class="empty-state-actions">
                        ${this.selectedSubject ? `
                            <button class="btn btn-outline" onclick="window.weekPage.clearFilter()">
                                عرض جميع النشرات
                            </button>
                        ` : ''}
                        
                        <a href="year.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}" 
                           class="btn btn-primary">
                            العودة لعرض السنة
                        </a>
                    </div>
                </div>
            `;
            return;
        }
        
        // Group bulletins by subject
        const bulletinsBySubject = this.groupBulletinsBySubject(bulletinsToShow);
        
        let html = '<div class="bulletins-content">';
        
        Object.entries(bulletinsBySubject).forEach(([subject, bulletins]) => {
            const subjectInfo = this.allSubjects.find(s => s.ar === subject);
            
            html += `
                <div class="subject-section" data-subject="${subject}">
                    <div class="subject-header">
                        <div class="subject-info">
                            <h2 class="subject-name">${subject}</h2>
                            ${subjectInfo ? `
                                <p class="subject-name-en">${subjectInfo.en}</p>
                            ` : ''}
                        </div>
                        <div class="subject-meta">
                            <span class="bulletin-count">${bulletins.length} نشرة</span>
                            ${subjectInfo?.credit_hours ? `
                                <span class="credit-hours">${subjectInfo.credit_hours} ساعة معتمدة</span>
                            ` : ''}
                        </div>
                    </div>
                    
                    <div class="subject-bulletins">
                        ${bulletins.map(bulletin => this.renderBulletinCard(bulletin, subjectInfo)).join('')}
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        
        container.innerHTML = html;
        
        // Apply department colors to subject sections
        this.applySubjectColors();
    }

    // Group bulletins by subject
    groupBulletinsBySubject(bulletins) {
        const grouped = {};
        bulletins.forEach(bulletin => {
            if (!grouped[bulletin.subject]) {
                grouped[bulletin.subject] = [];
            }
            grouped[bulletin.subject].push(bulletin);
        });
        return grouped;
    }

    // Render individual bulletin card
    renderBulletinCard(bulletin, subjectInfo) {
        return `
            <div class="bulletin-card">
                <div class="bulletin-header">
                    <div class="bulletin-title">
                        <h3>${bulletin.subject}</h3>
                        <span class="bulletin-week">الأسبوع ${this.currentWeek}</span>
                    </div>
                </div>
                
                <div class="bulletin-content">
                    ${bulletin.topics ? `
                        <div class="bulletin-section">
                            <h4 class="section-title">
                                <span class="section-icon">📝</span>
                                الموضوعات المطروحة
                            </h4>
                            <div class="section-content">
                                <p>${bulletin.topics}</p>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${bulletin.resources ? `
                        <div class="bulletin-section">
                            <h4 class="section-title">
                                <span class="section-icon">📚</span>
                                المصادر والمراجع
                            </h4>
                            <div class="section-content">
                                <p>${bulletin.resources}</p>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${bulletin.notes ? `
                        <div class="bulletin-section">
                            <h4 class="section-title">
                                <span class="section-icon">📌</span>
                                ملاحظات هامة
                            </h4>
                            <div class="section-content">
                                <p>${bulletin.notes}</p>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${bulletin.assignments ? `
                        <div class="bulletin-section">
                            <h4 class="section-title">
                                <span class="section-icon">✏️</span>
                                التكليفات والواجبات
                            </h4>
                            <div class="section-content">
                                <p>${bulletin.assignments}</p>
                            </div>
                        </div>
                    ` : ''}
                    
                    ${bulletin.exam_info ? `
                        <div class="bulletin-section highlight">
                            <h4 class="section-title">
                                <span class="section-icon">📝</span>
                                معلومات الامتحان
                            </h4>
                            <div class="section-content">
                                <p>${bulletin.exam_info}</p>
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <div class="bulletin-footer">
                    <div class="bulletin-meta">
                        ${subjectInfo ? `
                            <span class="meta-item">
                                <span class="meta-label">الاسم الإنجليزي:</span>
                                <span class="meta-value">${subjectInfo.en}</span>
                            </span>
                        ` : ''}
                        <span class="meta-item">
                            <span class="meta-label">الأسبوع:</span>
                            <span class="meta-value">${this.currentWeek}</span>
                        </span>
                    </div>
                    
                    <div class="bulletin-actions">
                        ${this.currentWeek > 1 ? `
                            <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&week=${this.currentWeek - 1}&subject=${encodeURIComponent(bulletin.subject)}" 
                               class="btn btn-outline btn-sm">
                                الأسبوع السابق
                            </a>
                        ` : ''}
                        
                        ${this.currentWeek < this.totalWeeks ? `
                            <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&week=${this.currentWeek + 1}&subject=${encodeURIComponent(bulletin.subject)}" 
                               class="btn btn-outline btn-sm">
                                الأسبوع التالي
                            </a>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // Apply department colors to subject sections
    applySubjectColors() {
        const sections = document.querySelectorAll('.subject-section');
        sections.forEach(section => {
            window.utils.applyDepartmentColors(section, this.department, 'border');
        });
    }

    // Get unique subjects count
    getUniqueSubjectsCount() {
        const uniqueSubjects = new Set(this.weekBulletins.map(b => b.subject));
        return uniqueSubjects.size;
    }

    // Navigate to specific week
    navigateToWeek(week) {
        const weekNum = parseInt(week);
        if (weekNum < 1 || weekNum > this.totalWeeks) return;
        
        // Build new URL
        const url = new URL(window.location);
        url.searchParams.set('week', weekNum);
        
        // Navigate
        window.location.href = url.toString();
    }

    // Filter by subject
    filterBySubject(subject) {
        this.selectedSubject = subject || null;
        
        // Update URL
        const url = new URL(window.location);
        if (subject) {
            url.searchParams.set('subject', subject);
        } else {
            url.searchParams.delete('subject');
        }
        window.history.pushState({}, '', url);
        
        // Re-render
        this.renderSubjectFilter();
        this.renderBulletins();
    }

    // Clear filter
    clearFilter() {
        this.filterBySubject('');
    }

    // Setup event listeners
    setupEventListeners() {
        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) return;
            
            switch (e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.navigateToWeek(this.currentWeek - 1);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.navigateToWeek(this.currentWeek + 1);
                    break;
                case 'Escape':
                    if (this.selectedSubject) {
                        this.clearFilter();
                    }
                    break;
            }
        });
        
        // Handle browser back/forward
        window.addEventListener('popstate', () => {
            this.handleURLChange();
        });
        
        // Print shortcut
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
                e.preventDefault();
                this.printWeek();
            }
        });
    }

    // Handle URL parameter changes
    handleURLChange() {
        const week = parseInt(window.utils.getURLParam('week')) || 1;
        const subject = window.utils.getURLParam('subject');
        
        // Only reload if week changed
        if (week !== this.currentWeek) {
            window.location.reload();
        } else {
            this.selectedSubject = subject;
            this.renderSubjectFilter();
            this.renderBulletins();
        }
    }

    // Export week data
    exportWeekData() {
        const data = {
            department: this.department,
            year: this.currentYear,
            semester: this.currentSemester,
            week: this.currentWeek,
            bulletins: this.weekBulletins,
            subjects: this.allSubjects,
            statistics: {
                totalBulletins: this.weekBulletins.length,
                uniqueSubjects: this.getUniqueSubjectsCount()
            },
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `week-${this.currentWeek}-${this.department.slug}-year-${this.currentYear}-sem-${this.currentSemester}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Print week content
    printWeek() {
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        
        const printContent = `
            <h1>الأسبوع ${this.currentWeek}</h1>
            <h2>${this.department.name} - السنة ${yearName} - الفصل ${this.currentSemester}</h2>
            
            ${this.weekBulletins.map(bulletin => `
                <div class="bulletin-print">
                    <h3>${bulletin.subject}</h3>
                    ${bulletin.topics ? `
                        <div class="section">
                            <h4>الموضوعات:</h4>
                            <p>${bulletin.topics}</p>
                        </div>
                    ` : ''}
                    ${bulletin.resources ? `
                        <div class="section">
                            <h4>المصادر:</h4>
                            <p>${bulletin.resources}</p>
                        </div>
                    ` : ''}
                    ${bulletin.notes ? `
                        <div class="section">
                            <h4>ملاحظات:</h4>
                            <p>${bulletin.notes}</p>
                        </div>
                    ` : ''}
                    ${bulletin.assignments ? `
                        <div class="section">
                            <h4>التكليفات:</h4>
                            <p>${bulletin.assignments}</p>
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        `;
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>الأسبوع ${this.currentWeek} - ${this.department.name}</title>
                <style>
                    body { font-family: 'Cairo', sans-serif; direction: rtl; margin: 20px; }
                    .bulletin-print { margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; }
                    .section { margin: 15px 0; }
                    h4 { color: #333; margin-bottom: 10px; }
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

    // Get week summary for navigation
    getWeekSummary() {
        return {
            week: this.currentWeek,
            totalBulletins: this.weekBulletins.length,
            subjects: [...new Set(this.weekBulletins.map(b => b.subject))],
            hasContent: this.weekBulletins.length > 0
        };
    }

    // Get navigation context for related weeks
    getNavigationContext() {
        return {
            previousWeek: this.currentWeek > 1 ? this.currentWeek - 1 : null,
            nextWeek: this.currentWeek < this.totalWeeks ? this.currentWeek + 1 : null,
            currentWeek: this.currentWeek,
            totalWeeks: this.totalWeeks,
            progress: Math.round((this.currentWeek / this.totalWeeks) * 100)
        };
    }
}

// Initialize week page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on week page
    if (document.body.classList.contains('page-week')) {
        window.weekPage = new WeekPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WeekPage;
}