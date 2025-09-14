// Year view page functionality for ZESU website
class YearPage {
    constructor() {
        this.department = null;
        this.subjects = [];
        this.bulletins = [];
        this.currentYear = 1;
        this.currentSemester = 1;
        this.selectedSubject = null;
        this.currentWeek = 1;
        this.totalWeeks = 15;
        this.isLoading = false;
        
        this.init();
    }

    // Initialize year page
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
            this.renderSubjects();
            this.renderWeeklyNavigation();
            this.renderBulletins();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing year page:', error);
            this.showError('حدث خطأ في تحميل بيانات السنة الدراسية');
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
        
        // Load curricula and extract subjects
        const curricula = await window.utils.loadCurricula();
        this.extractSubjects(curricula, deptSlug);
        
        // Load bulletins for all weeks
        await this.loadAllBulletins(deptSlug);
        
        // Update page title
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        document.title = `السنة ${yearName} - الفصل ${this.currentSemester} - ${this.department.name}`;
    }

    // Extract subjects for current year/semester
    extractSubjects(curricula, deptSlug) {
        if (!curricula || !curricula[deptSlug]) {
            this.subjects = [];
            return;
        }
        
        const deptCurricula = curricula[deptSlug];
        
        if (deptSlug === 'prep') {
            // For prep department
            this.subjects = deptCurricula[`semester_${this.currentSemester}`] || [];
        } else {
            // For other departments
            const yearData = deptCurricula[`year_${this.currentYear}`];
            this.subjects = yearData?.[`semester_${this.currentSemester}`] || [];
        }
    }

    // Load bulletins for all weeks
    async loadAllBulletins(deptSlug) {
        this.bulletins = [];
        
        for (let week = 1; week <= this.totalWeeks; week++) {
            try {
                const weekBulletin = await window.utils.loadWeekBulletin(
                    deptSlug, this.currentYear, this.currentSemester, week
                );
                
                if (weekBulletin && Array.isArray(weekBulletin)) {
                    weekBulletin.forEach(bulletin => {
                        this.bulletins.push({
                            ...bulletin,
                            week
                        });
                    });
                }
            } catch (error) {
                // Skip missing files
            }
        }
        
        // Sort by week
        this.bulletins.sort((a, b) => a.week - b.week);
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
            <span class="breadcrumb-current">السنة ${yearName} - الفصل ${this.currentSemester}</span>
        `;
    }

    // Render page header
    renderPageHeader() {
        const header = document.getElementById('pageHeader');
        if (!header) return;
        
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        
        header.innerHTML = `
            <div class="year-header">
                <div class="year-header-content">
                    <div class="year-info">
                        <h1 class="year-title">السنة ${yearName} - الفصل ${this.currentSemester}</h1>
                        <p class="year-subtitle">${this.department.name}</p>
                        <div class="year-meta">
                            <span class="meta-item">
                                <span class="meta-icon">📚</span>
                                ${this.subjects.length} مادة دراسية
                            </span>
                            <span class="meta-item">
                                <span class="meta-icon">📋</span>
                                ${this.bulletins.length} نشرة أسبوعية
                            </span>
                            <span class="meta-item">
                                <span class="meta-icon">📅</span>
                                ${this.getActiveWeeksCount()} أسبوع نشط
                            </span>
                        </div>
                    </div>
                    
                    <div class="year-navigation">
                        ${this.renderYearSemesterSelector()}
                    </div>
                </div>
            </div>
        `;
    }

    // Render year/semester selector
    renderYearSemesterSelector() {
        if (this.department.slug === 'prep') {
            return `
                <div class="semester-selector">
                    <a href="year.html?slug=${this.department.slug}&year=1&sem=1" 
                       class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}">
                        الفصل الأول
                    </a>
                    <a href="year.html?slug=${this.department.slug}&year=1&sem=2" 
                       class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}">
                        الفصل الثاني
                    </a>
                </div>
            `;
        }
        
        return `
            <div class="year-semester-selector">
                <div class="year-selector">
                    <a href="year.html?slug=${this.department.slug}&year=1&sem=${this.currentSemester}" 
                       class="selector-btn ${this.currentYear === 1 ? 'active' : ''}">
                        السنة الأولى
                    </a>
                    <a href="year.html?slug=${this.department.slug}&year=2&sem=${this.currentSemester}" 
                       class="selector-btn ${this.currentYear === 2 ? 'active' : ''}">
                        السنة الثانية
                    </a>
                </div>
                <div class="semester-selector">
                    <a href="year.html?slug=${this.department.slug}&year=${this.currentYear}&sem=1" 
                       class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}">
                        الفصل الأول
                    </a>
                    <a href="year.html?slug=${this.department.slug}&year=${this.currentYear}&sem=2" 
                       class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}">
                        الفصل الثاني
                    </a>
                </div>
            </div>
        `;
    }

    // Render subjects grid
    renderSubjects() {
        const container = document.getElementById('subjectsGrid');
        if (!container) return;
        
        if (this.subjects.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <h3>لا توجد مواد دراسية</h3>
                    <p>لم يتم إضافة مواد دراسية لهذا الفصل بعد</p>
                </div>
            `;
            return;
        }
        
        const html = this.subjects.map(subject => {
            const subjectBulletins = this.bulletins.filter(b => 
                b.subject === subject.ar || b.subjectEn === subject.en
            );
            
            return `
                <div class="subject-card ${this.selectedSubject === subject.ar ? 'selected' : ''}" 
                     data-subject="${subject.ar}">
                    <div class="subject-header">
                        <h3 class="subject-name">${subject.ar}</h3>
                        <p class="subject-name-en">${subject.en}</p>
                    </div>
                    
                    <div class="subject-details">
                        <div class="subject-meta">
                            ${subject.credit_hours ? `
                                <span class="meta-item">
                                    <span class="meta-icon">⏱️</span>
                                    ${subject.credit_hours} ساعة معتمدة
                                </span>
                            ` : ''}
                            
                            <span class="meta-item">
                                <span class="meta-icon">📋</span>
                                ${subjectBulletins.length} نشرة
                            </span>
                            
                            ${subject.prerequisite ? `
                                <span class="meta-item">
                                    <span class="meta-icon">📝</span>
                                    المتطلب: ${subject.prerequisite}
                                </span>
                            ` : ''}
                        </div>
                        
                        ${subject.description ? `
                            <p class="subject-description">${subject.description}</p>
                        ` : ''}
                    </div>
                    
                    <div class="subject-progress">
                        <div class="progress-info">
                            <span class="progress-label">التقدم الأسبوعي</span>
                            <span class="progress-value">${subjectBulletins.length}/${this.totalWeeks}</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" 
                                 style="width: ${(subjectBulletins.length / this.totalWeeks) * 100}%"></div>
                        </div>
                    </div>
                    
                    <div class="subject-actions">
                        <button class="btn btn-primary btn-sm" 
                                onclick="window.yearPage.selectSubject('${subject.ar}')">
                            عرض النشرات
                        </button>
                        
                        ${subjectBulletins.length > 0 ? `
                            <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&week=1&subject=${encodeURIComponent(subject.ar)}" 
                               class="btn btn-outline btn-sm">
                                بدء من الأسبوع 1
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
        
        container.innerHTML = html;
    }

    // Render weekly navigation
    renderWeeklyNavigation() {
        const container = document.getElementById('weeklyNavigation');
        if (!container) return;
        
        let html = '<div class="weekly-nav">';
        
        // Week selector
        html += '<div class="week-selector">';
        html += '<h3>الأسابيع الدراسية</h3>';
        html += '<div class="weeks-grid">';
        
        for (let week = 1; week <= this.totalWeeks; week++) {
            const weekBulletins = this.bulletins.filter(b => b.week === week);
            const hasContent = weekBulletins.length > 0;
            const isCurrentWeek = week === this.currentWeek;
            
            html += `
                <div class="week-item ${isCurrentWeek ? 'current' : ''} ${hasContent ? 'has-content' : ''}" 
                     data-week="${week}">
                    <div class="week-number">${week}</div>
                    <div class="week-content-count">${weekBulletins.length}</div>
                    ${hasContent ? `
                        <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&week=${week}" 
                           class="week-link">
                            عرض الأسبوع
                        </a>
                    ` : '<span class="week-empty">لا توجد محتويات</span>'}
                </div>
            `;
        }
        
        html += '</div></div>';
        
        // Current week highlight
        html += `
            <div class="current-week-info">
                <h4>الأسبوع الحالي: ${this.currentWeek}</h4>
                <div class="week-navigation-controls">
                    <button class="btn btn-outline btn-sm" 
                            onclick="window.yearPage.navigateToWeek(${this.currentWeek - 1})"
                            ${this.currentWeek <= 1 ? 'disabled' : ''}>
                        ← الأسبوع السابق
                    </button>
                    <button class="btn btn-outline btn-sm" 
                            onclick="window.yearPage.navigateToWeek(${this.currentWeek + 1})"
                            ${this.currentWeek >= this.totalWeeks ? 'disabled' : ''}>
                        الأسبوع التالي →
                    </button>
                </div>
            </div>
        `;
        
        html += '</div>';
        
        container.innerHTML = html;
    }

    // Render bulletins for current selection
    renderBulletins() {
        const container = document.getElementById('bulletinsContent');
        if (!container) return;
        
        let bulletinsToShow = this.bulletins;
        
        // Filter by selected subject if any
        if (this.selectedSubject) {
            bulletinsToShow = this.bulletins.filter(b => 
                b.subject === this.selectedSubject || b.subjectEn === this.selectedSubject
            );
        }
        
        // Filter by current week if specified
        if (this.currentWeek > 0) {
            bulletinsToShow = bulletinsToShow.filter(b => b.week === this.currentWeek);
        }
        
        if (bulletinsToShow.length === 0) {
            const message = this.selectedSubject ? 
                `لا توجد نشرات متوفرة لمادة ${this.selectedSubject}` :
                'لا توجد نشرات متوفرة للأسبوع الحالي';
                
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>لا توجد نشرات</h3>
                    <p>${message}</p>
                    ${this.selectedSubject ? `
                        <button class="btn btn-outline" onclick="window.yearPage.clearSubjectFilter()">
                            عرض جميع النشرات
                        </button>
                    ` : ''}
                </div>
            `;
            return;
        }
        
        // Group bulletins by week
        const bulletinsByWeek = this.groupBulletinsByWeek(bulletinsToShow);
        
        let html = '<div class="bulletins-list">';
        
        Object.keys(bulletinsByWeek).sort((a, b) => parseInt(a) - parseInt(b)).forEach(week => {
            const weekBulletins = bulletinsByWeek[week];
            
            html += `
                <div class="week-section">
                    <div class="week-header">
                        <h3>الأسبوع ${week}</h3>
                        <span class="week-count">${weekBulletins.length} نشرة</span>
                    </div>
                    
                    <div class="week-bulletins">
                        ${weekBulletins.map(bulletin => this.renderBulletinCard(bulletin)).join('')}
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        
        container.innerHTML = html;
    }

    // Group bulletins by week
    groupBulletinsByWeek(bulletins) {
        const grouped = {};
        bulletins.forEach(bulletin => {
            if (!grouped[bulletin.week]) {
                grouped[bulletin.week] = [];
            }
            grouped[bulletin.week].push(bulletin);
        });
        return grouped;
    }

    // Render individual bulletin card
    renderBulletinCard(bulletin) {
        return `
            <div class="bulletin-card">
                <div class="bulletin-header">
                    <div class="bulletin-subject">
                        <h4>${bulletin.subject}</h4>
                        <p class="bulletin-subject-en">${bulletin.subjectEn}</p>
                    </div>
                    <div class="bulletin-meta">
                        <span class="bulletin-week">الأسبوع ${bulletin.week}</span>
                    </div>
                </div>
                
                ${bulletin.topics ? `
                    <div class="bulletin-content">
                        <h5>الموضوعات:</h5>
                        <p>${bulletin.topics}</p>
                    </div>
                ` : ''}
                
                ${bulletin.resources ? `
                    <div class="bulletin-resources">
                        <h5>المصادر:</h5>
                        <p>${bulletin.resources}</p>
                    </div>
                ` : ''}
                
                ${bulletin.notes ? `
                    <div class="bulletin-notes">
                        <h5>ملاحظات:</h5>
                        <p>${bulletin.notes}</p>
                    </div>
                ` : ''}
                
                <div class="bulletin-actions">
                    <a href="week.html?slug=${this.department.slug}&year=${this.currentYear}&sem=${this.currentSemester}&week=${bulletin.week}&subject=${encodeURIComponent(bulletin.subject)}" 
                       class="btn btn-primary btn-sm">
                        عرض التفاصيل
                    </a>
                </div>
            </div>
        `;
    }

    // Get active weeks count
    getActiveWeeksCount() {
        const activeWeeks = new Set(this.bulletins.map(b => b.week));
        return activeWeeks.size;
    }

    // Select a subject for filtering
    selectSubject(subjectName) {
        this.selectedSubject = subjectName;
        
        // Update URL
        const url = new URL(window.location);
        url.searchParams.set('subject', subjectName);
        window.history.pushState({}, '', url);
        
        // Update UI
        this.updateSubjectSelection();
        this.renderBulletins();
    }

    // Clear subject filter
    clearSubjectFilter() {
        this.selectedSubject = null;
        
        // Update URL
        const url = new URL(window.location);
        url.searchParams.delete('subject');
        window.history.pushState({}, '', url);
        
        // Update UI
        this.updateSubjectSelection();
        this.renderBulletins();
    }

    // Update subject selection UI
    updateSubjectSelection() {
        document.querySelectorAll('.subject-card').forEach(card => {
            card.classList.remove('selected');
            if (this.selectedSubject && card.dataset.subject === this.selectedSubject) {
                card.classList.add('selected');
            }
        });
    }

    // Navigate to specific week
    navigateToWeek(week) {
        if (week < 1 || week > this.totalWeeks) return;
        
        this.currentWeek = week;
        
        // Update URL
        const url = new URL(window.location);
        url.searchParams.set('week', week);
        window.history.pushState({}, '', url);
        
        // Update UI
        this.renderWeeklyNavigation();
        this.renderBulletins();
    }

    // Setup event listeners
    setupEventListeners() {
        // Week selection
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('week-item') || e.target.closest('.week-item')) {
                const weekItem = e.target.closest('.week-item');
                const week = parseInt(weekItem.dataset.week);
                if (week) {
                    this.navigateToWeek(week);
                }
            }
        });
        
        // Subject card clicks
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('subject-card') || e.target.closest('.subject-card')) {
                const card = e.target.closest('.subject-card');
                const subject = card.dataset.subject;
                if (subject && !e.target.classList.contains('btn')) {
                    this.selectSubject(subject);
                }
            }
        });
        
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
                        this.clearSubjectFilter();
                    }
                    break;
            }
        });
        
        // Handle browser back/forward
        window.addEventListener('popstate', () => {
            this.handleURLChange();
        });
    }

    // Handle URL parameter changes
    handleURLChange() {
        const week = parseInt(window.utils.getURLParam('week')) || 1;
        const subject = window.utils.getURLParam('subject');
        
        this.currentWeek = week;
        this.selectedSubject = subject;
        
        this.updateSubjectSelection();
        this.renderWeeklyNavigation();
        this.renderBulletins();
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

    // Export year data
    exportYearData() {
        const data = {
            department: this.department,
            year: this.currentYear,
            semester: this.currentSemester,
            subjects: this.subjects,
            bulletins: this.bulletins,
            statistics: {
                totalSubjects: this.subjects.length,
                totalBulletins: this.bulletins.length,
                activeWeeks: this.getActiveWeeksCount()
            },
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `year-${this.currentYear}-sem-${this.currentSemester}-${this.department.slug}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Print year summary
    printYearSummary() {
        const yearName = this.department.slug === 'prep' ? 'الإعدادية' : 
                        this.currentYear === 1 ? 'الأولى' : 'الثانية';
        
        const printContent = `
            <h1>${this.department.name} - السنة ${yearName} - الفصل ${this.currentSemester}</h1>
            
            <h2>المواد الدراسية</h2>
            ${this.subjects.map(subject => `
                <div class="subject">
                    <h3>${subject.ar} (${subject.en})</h3>
                    ${subject.credit_hours ? `<p>الساعات المعتمدة: ${subject.credit_hours}</p>` : ''}
                    ${subject.description ? `<p>${subject.description}</p>` : ''}
                </div>
            `).join('')}
            
            <h2>ملخص النشرات الأسبوعية</h2>
            <p>إجمالي النشرات: ${this.bulletins.length}</p>
            <p>الأسابيع النشطة: ${this.getActiveWeeksCount()}/${this.totalWeeks}</p>
        `;
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>السنة ${yearName} - ${this.department.name}</title>
                <style>
                    body { font-family: 'Cairo', sans-serif; direction: rtl; }
                    .subject { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; }
                    h3 { color: #333; }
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
}

// Initialize year page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on year page
    if (document.body.classList.contains('page-year')) {
        window.yearPage = new YearPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = YearPage;
}