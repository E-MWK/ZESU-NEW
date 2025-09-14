// Curricula page functionality for ZESU website
class CurriculaPage {
    constructor() {
        this.departments = [];
        this.curricula = {};
        this.currentDepartment = null;
        this.currentView = 'overview';
        this.searchQuery = '';
        this.currentYear = 1;
        this.currentSemester = 1;
        this.isLoading = false;
        
        this.init();
    }

    // Initialize curricula page
    async init() {
        // Wait for utils to be available
        if (typeof window.utils === 'undefined') {
            setTimeout(() => this.init(), 100);
            return;
        }
        
        try {
            this.isLoading = true;
            window.utils.showLoading();
            
            // Load data
            await this.loadData();
            
            // Get department from URL hash
            const hash = window.location.hash.slice(1);
            if (hash) {
                this.currentDepartment = hash;
            }
            
            // Setup page
            this.renderDepartmentSelector();
            this.renderSearchAndFilters();
            this.renderContent();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing curricula page:', error);
            this.showError('Ø­Ø¯Ø« Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ©');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load all required data
    async loadData() {
        // Load departments
        this.departments = await window.utils.loadDepartments();
        
        // Load all curricula
        this.curricula = await window.utils.loadCurricula();
        
        // Update page title
        document.title = 'Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© - Ø§ØªØ­Ø§Ø¯ Ø·Ù„Ø§Ø¨ Ù‡Ù†Ø¯Ø³Ø© Ø§Ù„Ø²Ù‚Ø§Ø²ÙŠÙ‚';
    }

    // Render department selector
    renderDepartmentSelector() {
        const container = document.getElementById('departmentSelector') || document.getElementById('tocGrid');
        if (!container) return;
        
        container.innerHTML = `
            <div class="department-selector">
                <h2>Ø§Ø®ØªØ± Ø§Ù„Ù‚Ø³Ù…</h2>
                <div class="departments-grid">
                    <div class="department-option ${!this.currentDepartment ? 'active' : ''}" 
                         data-dept="all">
                        <div class="dept-icon">ðŸ›ï¸</div>
                        <div class="dept-name">كل الأقسام</div>
                        <div class="dept-count">${this.departments.length} قسم</div>
                    </div>
                    
                    ${this.departments.map(dept => {
                        const deptCurricula = this.curricula[dept.slug];
                        const subjectsCount = this.getSubjectsCount(dept.slug);
                        
                        return `
                            <div class="department-option ${this.currentDepartment === dept.slug ? 'active' : ''}" 
                                 data-dept="${dept.slug}">
                                <div class="dept-icon">${dept.icon || 'ðŸ›ï¸'}</div>
                                <div class="dept-name">${dept.name}</div>
                                <div class="dept-name-en">${dept.nameEn || ""}</div>
                                <div class="dept-count">${subjectsCount} مادة</div>
                                ${!deptCurricula ? '<div class="dept-status">ØºÙŠØ± Ù…ØªÙˆÙØ±</div>' : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
        
        // Apply department colors
        this.departments.forEach(dept => {
            const option = container.querySelector(`[data-dept="${dept.slug}"]`);
            if (option) {
                window.utils.applyDepartmentColors(option, dept, 'border');
            }
        });
    }

    // Render search and filters
    renderSearchAndFilters() {
        const container = document.getElementById('searchAndFilters');
        if (!container) return;
        
        container.innerHTML = `
            <div class="curricula-controls">
                <div class="search-section">
                    <div class="search-box">
                        <input type="text" 
                               id="curriculaSearch" 
                               placeholder="Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ø§Ù„Ù…ÙˆØ§Ø¯ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ©..."
                               value="${this.searchQuery}">
                        <button class="search-btn" onclick="window.curriculaPage.performSearch()">
                            ðŸ”
                        </button>
                    </div>
                    
                    ${this.searchQuery ? `
                        <button class="clear-search-btn" onclick="window.curriculaPage.clearSearch()">
                            Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø¨Ø­Ø«
                        </button>
                    ` : ''}
                </div>
                
                ${this.currentDepartment && this.currentDepartment !== 'all' ? `
                    <div class="view-controls">
                        <div class="year-selector">
                            ${this.renderYearSemesterSelector()}
                        </div>
                        
                        <div class="view-toggle">
                            <button class="toggle-btn ${this.currentView === 'overview' ? 'active' : ''}" 
                                    data-view="overview">
                                Ù†Ø¸Ø±Ø© Ø¹Ø§Ù…Ø©
                            </button>
                            <button class="toggle-btn ${this.currentView === 'detailed' ? 'active' : ''}" 
                                    data-view="detailed">
                                ØªÙØµÙŠÙ„ÙŠ
                            </button>
                            <button class="toggle-btn ${this.currentView === 'list' ? 'active' : ''}" 
                                    data-view="list">
                                Ù‚Ø§Ø¦Ù…Ø©
                            </button>
                        </div>
                    </div>
                ` : ''}
            </div>
            
            <div class="curricula-stats">
                ${this.renderStatistics()}
            </div>
        `;
    }

    // Helpers: tolerate different subject schemas across datasets
    getSubjectNameAr(subject) {
        return (subject && (subject.ar || subject.name || subject.subject)) || '';
    }
    getSubjectNameEn(subject) {
        return (subject && (subject.en || subject.nameEn || subject.subjectEn)) || '';
    }
    getSubjectCredits(subject) {
        return (subject && (subject.credit_hours || subject.credits || subject.creditHours)) || 0;
    }

    // Render year/semester selector for specific department
    renderYearSemesterSelector() {
        if (!this.currentDepartment || this.currentDepartment === 'all') return '';
        
        const dept = this.departments.find(d => d.slug === this.currentDepartment);
        if (!dept) return '';
        
        if (dept.slug === 'prep') {
            return `
                <div class="semester-selector">
                    <button class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}" 
                            data-semester="1">
                        Ø§Ù„ÙØµÙ„ Ø§Ù„Ø£ÙˆÙ„
                    </button>
                    <button class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}" 
                            data-semester="2">
                        Ø§Ù„ÙØµÙ„ Ø§Ù„Ø«Ø§Ù†ÙŠ
                    </button>
                </div>
            `;
        }
        
        return `
            <div class="year-semester-selector">
                <div class="year-btns">
                    <button class="selector-btn ${this.currentYear === 1 ? 'active' : ''}" 
                            data-year="1">
                        Ø§Ù„Ø³Ù†Ø© Ø§Ù„Ø£ÙˆÙ„Ù‰
                    </button>
                    <button class="selector-btn ${this.currentYear === 2 ? 'active' : ''}" 
                            data-year="2">
                        Ø§Ù„Ø³Ù†Ø© Ø§Ù„Ø«Ø§Ù†ÙŠØ©
                    </button>
                </div>
                <div class="semester-btns">
                    <button class="selector-btn ${this.currentSemester === 1 ? 'active' : ''}" 
                            data-semester="1">
                        Ø§Ù„ÙØµÙ„ Ø§Ù„Ø£ÙˆÙ„
                    </button>
                    <button class="selector-btn ${this.currentSemester === 2 ? 'active' : ''}" 
                            data-semester="2">
                        Ø§Ù„ÙØµÙ„ Ø§Ù„Ø«Ø§Ù†ÙŠ
                    </button>
                </div>
            </div>
        `;
    }

    // Render statistics
    renderStatistics() {
        if (this.currentDepartment && this.currentDepartment !== 'all') {
            const dept = this.departments.find(d => d.slug === this.currentDepartment);
            const subjectsCount = this.getSubjectsCount(this.currentDepartment);
            const currentSubjects = this.getCurrentSubjects();
            
            return `
                <div class="stats-grid">
                    <div class="stat-item">
                        <span class="stat-icon">ðŸ“š</span>
                        <span class="stat-value">${subjectsCount}</span>
                        <span class="stat-label">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…ÙˆØ§Ø¯</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">ðŸ“‹</span>
                        <span class="stat-value">${currentSubjects.length}</span>
                        <span class="stat-label">Ø§Ù„Ù…ÙˆØ§Ø¯ Ø§Ù„Ø­Ø§Ù„ÙŠØ©</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">â±ï¸</span>
                        <span class="stat-value">${this.getTotalCreditHours()}</span>
                        <span class="stat-label">Ø§Ù„Ø³Ø§Ø¹Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©</span>
                    </div>
                </div>
            `;
        }
        
        const totalSubjects = this.getTotalSubjectsCount();
        const totalDepartments = this.departments.length;
        
        return `
            <div class="stats-grid">
                <div class="stat-item">
                    <span class="stat-icon">ðŸ›ï¸</span>
                    <span class="stat-value">${totalDepartments}</span>
                    <span class="stat-label">Ø§Ù„Ø£Ù‚Ø³Ø§Ù…</span>
                </div>
                <div class="stat-item">
                    <span class="stat-icon">ðŸ“š</span>
                    <span class="stat-value">${totalSubjects}</span>
                    <span class="stat-label">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…ÙˆØ§Ø¯</span>
                </div>
                <div class="stat-item">
                    <span class="stat-icon">ðŸ“Š</span>
                    <span class="stat-value">${Math.round(totalSubjects / totalDepartments)}</span>
                    <span class="stat-label">Ù…ØªÙˆØ³Ø· Ø§Ù„Ù…ÙˆØ§Ø¯</span>
                </div>
            </div>
        `;
    }

    // Render main content
    renderContent() {
        const container = document.getElementById('curriculaContent');
        if (!container) return;
        
        if (!this.currentDepartment || this.currentDepartment === 'all') {
            this.renderAllDepartments(container);
        } else {
            this.renderDepartmentCurricula(container);
        }
    }

    // Render all departments overview
    renderAllDepartments(container) {
        const filteredDepartments = this.filterDepartments();
        
        if (filteredDepartments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">ðŸ”</div>
                    <h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù†ØªØ§Ø¦Ø¬</h3>
                    <p>Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø£Ù‚Ø³Ø§Ù… ØªØ·Ø§Ø¨Ù‚ Ø§Ù„Ø¨Ø­Ø«</p>
                    <button class="btn btn-outline" onclick="window.curriculaPage.clearSearch()">
                        Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø¨Ø­Ø«
                    </button>
                </div>
            `;
            return;
        }
        
        let html = '<div class="departments-overview">';
        
        filteredDepartments.forEach(dept => {
            const deptCurricula = this.curricula[dept.slug];
            const subjectsCount = this.getSubjectsCount(dept.slug);
            
            html += `
                <div class="department-curricula-card" data-dept="${dept.slug}">
                    <div class="dept-card-header">
                        <div class="dept-info">
                            <div class="dept-icon">${dept.icon || 'ðŸ›ï¸'}</div>
                            <div class="dept-names">
                                <h3 class="dept-name">${dept.name}</h3>
                                <p class="dept-name-en">${dept.nameEn}</p>
                            </div>
                        </div>
                        <div class="dept-stats">
                            <span class="subjects-count">${subjectsCount} مادة</span>
                            <span class="subjects-count">${subjectsCount} مادة</span>
                    </div>
                    
                    ${deptCurricula ? `
                        <div class="dept-curricula-preview">
                            ${this.renderDepartmentPreview(dept.slug, deptCurricula)}
                        </div>
                        
                        <div class="dept-card-actions">
                            <button class="btn btn-primary" 
                                    onclick="window.curriculaPage.selectDepartment('${dept.slug}')">
                                Ø¹Ø±Ø¶ Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬
                            </button>
                            <a href="department.html?slug=${dept.slug}#curricula" 
                               class="btn btn-outline">
                                ØµÙØ­Ø© Ø§Ù„Ù‚Ø³Ù…
                            </a>
                        </div>
                    ` : `
                        <div class="dept-no-curricula">
                            <p>Ù„Ù… ÙŠØªÙ… Ø±ÙØ¹ Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© Ø¨Ø¹Ø¯</p>
                        </div>
                    `}
                </div>
            `;
        });
        
        html += '</div>';
        
        container.innerHTML = html;
        
        // Apply department colors
        filteredDepartments.forEach(dept => {
            const card = container.querySelector(`[data-dept="${dept.slug}"]`);
            if (card) {
                window.utils.applyDepartmentColors(card, dept);
            }
        });
    }

    // Render department curricula preview
    renderDepartmentPreview(deptSlug, curricula) {
        if (deptSlug === 'prep') {
            const sem1Count = curricula.semester_1?.length || 0;
            const sem2Count = curricula.semester_2?.length || 0;
            
            return `
                <div class="curricula-preview">
                    <div class="semester-preview">
                        <span class="semester-label">Ø§Ù„ÙØµÙ„ Ø§Ù„Ø£ÙˆÙ„:</span>
                        <span class="semester-count">${sem1Count} Ù…Ø§Ø¯Ø©</span>
                    </div>
                    <div class="semester-preview">
                        <span class="semester-label">Ø§Ù„ÙØµÙ„ Ø§Ù„Ø«Ø§Ù†ÙŠ:</span>
                        <span class="semester-count">${sem2Count} Ù…Ø§Ø¯Ø©</span>
                    </div>
                </div>
            `;
        }
        
        let html = '<div class="curricula-preview">';
        
        [1, 2].forEach(year => {
            const yearData = curricula[`year_${year}`];
            if (yearData) {
                const sem1Count = yearData.semester_1?.length || 0;
                const sem2Count = yearData.semester_2?.length || 0;
                
                html += `
                    <div class="year-preview">
                        <div class="year-label">Ø§Ù„Ø³Ù†Ø© ${year === 1 ? 'Ø§Ù„Ø£ÙˆÙ„Ù‰' : 'Ø§Ù„Ø«Ø§Ù†ÙŠØ©'}</div>
                        <div class="year-semesters">
                            <span class="semester-count">Ù1: ${sem1Count}</span>
                            <span class="semester-count">Ù2: ${sem2Count}</span>
                        </div>
                    </div>
                `;
            }
        });
        
        html += '</div>';
        return html;
    }

    // Render specific department curricula
    renderDepartmentCurricula(container) {
        const dept = this.departments.find(d => d.slug === this.currentDepartment);
        const curricula = this.curricula[this.currentDepartment];
        
        if (!dept || !curricula) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">ðŸ“š</div>
                    <h3>Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ ØºÙŠØ± Ù…ØªÙˆÙØ±Ø©</h3>
                    <p>Ù„Ù… ÙŠØªÙ… Ø±ÙØ¹ Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© Ù„Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø³Ù… Ø¨Ø¹Ø¯</p>
                    <button class="btn btn-outline" onclick="window.curriculaPage.selectDepartment('all')">
                        Ø¹Ø±Ø¶ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ù‚Ø³Ø§Ù…
                    </button>
                </div>
            `;
            return;
        }
        
        // Apply department colors to page
        window.utils.applyDepartmentColors(document.body, dept);
        
        let html = `
            <div class="department-curricula" data-dept="${dept.slug}">
                <div class="curricula-header">
                    <div class="dept-info">
                        <div class="dept-icon">${dept.icon || 'ðŸ›ï¸'}</div>
                        <div class="dept-names">
                            <h2 class="dept-name">${dept.name}</h2>
                            <p class="dept-name-en">${dept.nameEn}</p>
                        </div>
                    </div>
                </div>
                
                <div class="curricula-content">
                    ${this.renderCurriculaByView(curricula)}
                </div>
            </div>
        `;
        
        container.innerHTML = html;
    }

    // Render curricula based on current view
    renderCurriculaByView(curricula) {
        switch (this.currentView) {
            case 'overview':
                return this.renderOverviewView(curricula);
            case 'detailed':
                return this.renderDetailedView(curricula);
            case 'list':
                return this.renderListView(curricula);
            default:
                return this.renderOverviewView(curricula);
        }
    }

    // Render overview view
    renderOverviewView(curricula) {
        const dept = this.departments.find(d => d.slug === this.currentDepartment);
        
        if (dept.slug === 'prep') {
            const semester1 = curricula.semester_1 || [];
            const semester2 = curricula.semester_2 || [];
            
            return `
                <div class="overview-view">
                    <div class="semesters-overview">
                        <div class="semester-card">
                            <h3>Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø§Ù„Ø£ÙˆÙ„</h3>
                            <div class="semester-stats">
                                <span class="stat">${semester1.length} Ù…Ø§Ø¯Ø©</span>
                                <span class="stat">${this.calculateCreditHours(semester1)} Ø³Ø§Ø¹Ø© Ù…Ø¹ØªÙ…Ø¯Ø©</span>
                            </div>
                            <div class="subjects-preview">
                                ${semester1.slice(0, 3).map(subject => `
                                    <div class="subject-preview">${this.getSubjectNameAr(subject)}</div>
                                `).join('')}
                                ${semester1.length > 3 ? `<div class="more-subjects">Ùˆ ${semester1.length - 3} Ù…ÙˆØ§Ø¯ Ø£Ø®Ø±Ù‰</div>` : ''}
                            </div>
                        </div>
                        
                        <div class="semester-card">
                            <h3>Ø§Ù„ÙØµÙ„ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠ Ø§Ù„Ø«Ø§Ù†ÙŠ</h3>
                            <div class="semester-stats">
                                <span class="stat">${semester2.length} Ù…Ø§Ø¯Ø©</span>
                                <span class="stat">${this.calculateCreditHours(semester2)} Ø³Ø§Ø¹Ø© Ù…Ø¹ØªÙ…Ø¯Ø©</span>
                            </div>
                            <div class="subjects-preview">
                                ${semester2.slice(0, 3).map(subject => `
                                    <div class="subject-preview">${this.getSubjectNameAr(subject)}</div>
                                `).join('')}
                                ${semester2.length > 3 ? `<div class="more-subjects">Ùˆ ${semester2.length - 3} Ù…ÙˆØ§Ø¯ Ø£Ø®Ø±Ù‰</div>` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
        
        // For other departments
        let html = '<div class="overview-view">';
        
        [1, 2].forEach(year => {
            const yearData = curricula[`year_${year}`];
            if (yearData) {
                html += `
                    <div class="year-overview">
                        <h3>Ø§Ù„Ø³Ù†Ø© ${year === 1 ? 'Ø§Ù„Ø£ÙˆÙ„Ù‰' : 'Ø§Ù„Ø«Ø§Ù†ÙŠØ©'}</h3>
                        <div class="year-semesters">
                            ${[1, 2].map(semester => {
                                const subjects = yearData[`semester_${semester}`] || [];
                                return `
                                    <div class="semester-card">
                                        <h4>Ø§Ù„ÙØµÙ„ ${semester === 1 ? 'Ø§Ù„Ø£ÙˆÙ„' : 'Ø§Ù„Ø«Ø§Ù†ÙŠ'}</h4>
                                        <div class="semester-stats">
                                            <span class="stat">${subjects.length} Ù…Ø§Ø¯Ø©</span>
                                            <span class="stat">${this.calculateCreditHours(subjects)} Ø³Ø§Ø¹Ø© Ù…Ø¹ØªÙ…Ø¯Ø©</span>
                                        </div>
                                        <div class="subjects-preview">
                                            ${subjects.slice(0, 2).map(subject => `
                                                <div class="subject-preview">${this.getSubjectNameAr(subject)}</div>
                                            `).join('')}
                                            ${subjects.length > 2 ? `<div class="more-subjects">Ùˆ ${subjects.length - 2} Ù…ÙˆØ§Ø¯ Ø£Ø®Ø±Ù‰</div>` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }
        });
        
        html += '</div>';
        return html;
    }

    // Render detailed view
    renderDetailedView(curricula) {
        const subjects = this.getCurrentSubjects();
        
        if (subjects.length === 0) {
            return `
                <div class="empty-state">
                    <p>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¯ Ù„Ù„ÙØªØ±Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©</p>
                </div>
            `;
        }
        
        return `
            <div class="detailed-view">
                <div class="subjects-grid">
                    ${subjects.map(subject => `
                        <div class="subject-card-detailed">
                            <div class="subject-header">
                                <h4 class="subject-name">${this.getSubjectNameAr(subject)}</h4>
                                <p class="subject-name-en">${this.getSubjectNameEn(subject)}</p>
                            </div>
                            
                            <div class="subject-details">
                                ${this.getSubjectCredits(subject) ? `
                                    <div class="detail-item">
                                        <span class="detail-label">Ø§Ù„Ø³Ø§Ø¹Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©:</span>
                                        <span class="detail-value">${this.getSubjectCredits(subject)}</span>
                                    </div>
                                ` : ''}
                                
                                ${subject.prerequisite ? `
                                    <div class="detail-item">
                                        <span class="detail-label">Ø§Ù„Ù…ØªØ·Ù„Ø¨ Ø§Ù„Ø³Ø§Ø¨Ù‚:</span>
                                        <span class="detail-value">${subject.prerequisite}</span>
                                    </div>
                                ` : ''}
                                
                                ${subject.description ? `
                                    <div class="detail-item">
                                        <span class="detail-label">Ø§Ù„ÙˆØµÙ:</span>
                                        <p class="detail-description">${subject.description}</p>
                                    </div>
                                ` : ''}
                            </div>
                            
                            <div class="subject-actions">
                                <a href="year.html?slug=${this.currentDepartment}&year=${this.currentYear}&sem=${this.currentSemester}&subject=${encodeURIComponent(this.getSubjectNameAr(subject))}" 
                                   class="btn btn-primary btn-sm">
                                    Ø§Ù„Ù†Ø´Ø±Ø§Øª Ø§Ù„Ø£Ø³Ø¨ÙˆØ¹ÙŠØ©
                                </a>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // Render list view
    renderListView(curricula) {
        const subjects = this.getCurrentSubjects();
        
        if (subjects.length === 0) {
            return `
                <div class="empty-state">
                    <p>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¯ Ù„Ù„ÙØªØ±Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©</p>
                </div>
            `;
        }
        
        return `
            <div class="list-view">
                <div class="subjects-table">
                    <div class="table-header">
                        <div class="header-cell">Ø§Ù„Ù…Ø§Ø¯Ø©</div>
                        <div class="header-cell">Ø§Ù„Ø§Ø³Ù… Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ</div>
                        <div class="header-cell">Ø§Ù„Ø³Ø§Ø¹Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©</div>
                        <div class="header-cell">Ø§Ù„Ù…ØªØ·Ù„Ø¨ Ø§Ù„Ø³Ø§Ø¨Ù‚</div>
                        <div class="header-cell">Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</div>
                    </div>
                    
                    <div class="table-body">
                        ${subjects.map((subject, index) => `
                            <div class="table-row ${index % 2 === 0 ? 'even' : 'odd'}">
                                <div class="table-cell">
                                    <div class="subject-name-ar">${this.getSubjectNameAr(subject)}</div>
                                </div>
                                <div class="table-cell">
                                    <div class="subject-name-en">${this.getSubjectNameEn(subject)}</div>
                                </div>
                                <div class="table-cell">
                                    ${this.getSubjectCredits(subject) || '-'}
                                </div>
                                <div class="table-cell">
                                    ${subject.prerequisite || '-'}
                                </div>
                                <div class="table-cell">
                                    <a href="year.html?slug=${this.currentDepartment}&year=${this.currentYear}&sem=${this.currentSemester}&subject=${encodeURIComponent(this.getSubjectNameAr(subject))}" 
                                       class="btn btn-sm btn-outline">
                                        Ø§Ù„Ù†Ø´Ø±Ø§Øª
                                    </a>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    // Get current subjects based on selection
    getCurrentSubjects() {
        if (!this.currentDepartment || this.currentDepartment === 'all') return [];
        
        const curricula = this.curricula[this.currentDepartment];
        if (!curricula) return [];
        
        const dept = this.departments.find(d => d.slug === this.currentDepartment);
        
        if (dept.slug === 'prep') {
            return curricula[`semester_${this.currentSemester}`] || [];
        }
        
        const yearData = curricula[`year_${this.currentYear}`];
        return yearData?.[`semester_${this.currentSemester}`] || [];
    }

    // Get subjects count for department
    getSubjectsCount(deptSlug) {
        const curricula = this.curricula[deptSlug];
        if (!curricula) return 0;
        
        const dept = this.departments.find(d => d.slug === deptSlug);
        
        if (dept.slug === 'prep') {
            return (curricula.semester_1?.length || 0) + (curricula.semester_2?.length || 0);
        }
        
        let count = 0;
        [1, 2].forEach(year => {
            [1, 2].forEach(semester => {
                const subjects = curricula[`year_${year}`]?.[`semester_${semester}`];
                if (subjects) count += subjects.length;
            });
        });
        
        return count;
    }

    // Get total subjects count
    getTotalSubjectsCount() {
        return this.departments.reduce((total, dept) => total + this.getSubjectsCount(dept.slug), 0);
    }

    // Get total credit hours for current selection
    getTotalCreditHours() {
        const subjects = this.getCurrentSubjects();
        return this.calculateCreditHours(subjects);
    }

    // Calculate credit hours for subjects
    calculateCreditHours(subjects) {
        return subjects.reduce((total, subject) => {
            const hours = parseInt(this.getSubjectCredits(subject)) || 0;
            return total + hours;
        }, 0);
    }

    // Filter departments based on search
    filterDepartments() {
        if (!this.searchQuery) return this.departments;
        
        const query = this.searchQuery.toLowerCase();
        return this.departments.filter(dept => {
            // Search in department names
            if (dept.name.toLowerCase().includes(query) || 
                dept.nameEn.toLowerCase().includes(query)) {
                return true;
            }
            
            // Search in subjects
            const deptCurricula = this.curricula[dept.slug];
            if (deptCurricula) {
                const allSubjects = this.getAllSubjectsForDepartment(dept.slug);
                return allSubjects.some(subject => {
                    const ar = (this.getSubjectNameAr(subject) || '').toLowerCase();
                    const en = (this.getSubjectNameEn(subject) || '').toLowerCase();
                    return ar.includes(query) || en.includes(query);
                });
            }
            
            return false;
        });
    }

    // Get all subjects for a department
    getAllSubjectsForDepartment(deptSlug) {
        const curricula = this.curricula[deptSlug];
        if (!curricula) return [];
        
        const dept = this.departments.find(d => d.slug === deptSlug);
        const allSubjects = [];
        
        if (dept.slug === 'prep') {
            if (curricula.semester_1) allSubjects.push(...curricula.semester_1);
            if (curricula.semester_2) allSubjects.push(...curricula.semester_2);
        } else {
            [1, 2].forEach(year => {
                [1, 2].forEach(semester => {
                    const subjects = curricula[`year_${year}`]?.[`semester_${semester}`];
                    if (subjects) allSubjects.push(...subjects);
                });
            });
        }
        
        return allSubjects;
    }

    // Setup event listeners
    setupEventListeners() {
        // Department selection
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('department-option') || e.target.closest('.department-option')) {
                const option = e.target.closest('.department-option');
                const dept = option.dataset.dept;
                this.selectDepartment(dept);
            }
        });
        
        // Year/semester selection
        document.addEventListener('click', (e) => {
            if (e.target.dataset.year) {
                this.currentYear = parseInt(e.target.dataset.year);
                this.updateSelectors();
                this.renderContent();
            }
            
            if (e.target.dataset.semester) {
                this.currentSemester = parseInt(e.target.dataset.semester);
                this.updateSelectors();
                this.renderContent();
            }
        });
        
        // View toggle
        document.addEventListener('click', (e) => {
            if (e.target.dataset.view) {
                this.currentView = e.target.dataset.view;
                this.updateViewToggle();
                this.renderContent();
            }
        });
        
        // Search input
        const searchInput = document.getElementById('curriculaSearch');
        if (searchInput) {
            searchInput.addEventListener('input', 
                window.utils.debounce((e) => this.handleSearch(e.target.value), 300)
            );
        }
        
        // Handle hash changes
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.slice(1);
            if (hash !== this.currentDepartment) {
                this.selectDepartment(hash || 'all');
            }
        });
    }

    // Select department
    selectDepartment(deptSlug) {
        this.currentDepartment = deptSlug === 'all' ? null : deptSlug;
        
        // Update URL hash
        if (this.currentDepartment) {
            window.location.hash = this.currentDepartment;
        } else {
            window.location.hash = '';
        }
        
        // Reset filters
        this.currentYear = 1;
        this.currentSemester = 1;
        this.currentView = 'overview';
        
        // Re-render
        this.renderDepartmentSelector();
        this.renderSearchAndFilters();
        this.renderContent();
    }

    // Handle search
    handleSearch(query) {
        this.searchQuery = query;
        this.renderSearchAndFilters();
        this.renderContent();
    }

    // Perform search (for button click)
    performSearch() {
        const searchInput = document.getElementById('curriculaSearch');
        if (searchInput) {
            this.handleSearch(searchInput.value);
        }
    }

    // Clear search
    clearSearch() {
        this.searchQuery = '';
        const searchInput = document.getElementById('curriculaSearch');
        if (searchInput) {
            searchInput.value = '';
        }
        this.renderSearchAndFilters();
        this.renderContent();
    }

    // Update selectors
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

    // Update view toggle
    updateViewToggle() {
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.view === this.currentView) {
                btn.classList.add('active');
            }
        });
    }

    // Show error message
    showError(message) {
        const main = document.querySelector('main');
        if (main) {
            main.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">âš ï¸</div>
                    <h2>Ø­Ø¯Ø« Ø®Ø·Ø£</h2>
                    <p>${message}</p>
                    <div class="error-actions">
                        <button class="btn btn-primary" onclick="window.location.href='index.html'">
                            Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©
                        </button>
                        <button class="btn btn-outline" onclick="window.location.reload()">
                            Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©
                        </button>
                    </div>
                </div>
            `;
        }
    }

    // Export curricula data
    exportCurricula() {
        const data = {
            departments: this.departments,
            curricula: this.currentDepartment && this.currentDepartment !== 'all' ? 
                      { [this.currentDepartment]: this.curricula[this.currentDepartment] } : 
                      this.curricula,
            currentSelection: {
                department: this.currentDepartment,
                year: this.currentYear,
                semester: this.currentSemester
            },
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `curricula-${this.currentDepartment || 'all'}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Print curricula
    printCurricula() {
        const printContent = this.generatePrintContent();
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© - Ø§ØªØ­Ø§Ø¯ Ø·Ù„Ø§Ø¨ Ù‡Ù†Ø¯Ø³Ø© Ø§Ù„Ø²Ù‚Ø§Ø²ÙŠÙ‚</title>
                <style>
                    body { font-family: 'Cairo', sans-serif; direction: rtl; margin: 20px; }
                    .subject { margin-bottom: 15px; padding: 10px; border: 1px solid #ddd; }
                    .subject-name { font-weight: bold; margin-bottom: 5px; }
                    .subject-details { font-size: 14px; color: #666; }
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
        if (this.currentDepartment && this.currentDepartment !== 'all') {
            const dept = this.departments.find(d => d.slug === this.currentDepartment);
            const subjects = this.getCurrentSubjects();
            
            return `
                <h1>Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ©</h1>
                <h2>${dept.name} - Ø§Ù„Ø³Ù†Ø© ${this.currentYear} - Ø§Ù„ÙØµÙ„ ${this.currentSemester}</h2>
                
                ${subjects.map(subject => `
                    <div class="subject">
                        <div class="subject-name">${this.getSubjectNameAr(subject)} (${this.getSubjectNameEn(subject)}))</div>
                        <div class="subject-details">
                            ${this.getSubjectCredits(subject) ? `Ø§Ù„Ø³Ø§Ø¹Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©: ${this.getSubjectCredits(subject)} â€¢ ` : ''}
                            ${subject.prerequisite ? `Ø§Ù„Ù…ØªØ·Ù„Ø¨ Ø§Ù„Ø³Ø§Ø¨Ù‚: ${subject.prerequisite}` : ''}
                        </div>
                        ${subject.description ? `<p>${subject.description}</p>` : ''}
                    </div>
                `).join('')}
            `;
        }
        
        return `
            <h1>Ø§Ù„Ù…Ù†Ø§Ù‡Ø¬ Ø§Ù„Ø¯Ø±Ø§Ø³ÙŠØ© - Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ù‚Ø³Ø§Ù…</h1>
            ${this.departments.map(dept => {
                const subjectsCount = this.getSubjectsCount(dept.slug);
                return `
                    <div class="department">
                        <h2>${dept.name} (${dept.nameEn})</h2>
                        <p>Ø¹Ø¯Ø¯ Ø§Ù„Ù…ÙˆØ§Ø¯: ${subjectsCount}</p>
                    </div>
                `;
            }).join('')}
        `;
    }
}

// Initialize curricula page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on curricula page
    if (document.body.classList.contains('page-curricula')) {
        window.curriculaPage = new CurriculaPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CurriculaPage;
}







