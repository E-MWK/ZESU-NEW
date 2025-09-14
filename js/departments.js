// Departments page functionality for ZESU website
class DepartmentsPage {
    constructor() {
        this.departments = [];
        this.filteredDepartments = [];
        this.currentFilter = 'all';
        this.currentSort = 'name';
        this.searchQuery = '';
        this.isLoading = false;
        
        this.init();
    }

    // Initialize departments page
    async init() {
        // Wait for utils to be available
        if (typeof window.utils === 'undefined') {
            setTimeout(() => this.init(), 100);
            return;
        }
        
        try {
            this.isLoading = true;
            window.utils.showLoading();
            
            // Load departments data
            await this.loadDepartments();
            
            // Setup page
            this.setupFilters();
            this.setupSearch();
            this.setupSort();
            this.renderDepartments();
            this.renderStatistics();
            
            // Setup event listeners
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing departments page:', error);
            this.showError('حدث خطأ في تحميل بيانات الأقسام');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load departments data
    async loadDepartments() {
        this.departments = await window.utils.loadDepartments();
        this.filteredDepartments = [...this.departments];
        
        // Load additional data for each department
        for (const dept of this.departments) {
            await this.loadDepartmentDetails(dept);
        }
    }

    // Load additional details for each department
    async loadDepartmentDetails(department) {
        try {
            // Load curricula to get subjects count
            const curricula = await window.utils.loadCurricula();
            if (curricula && curricula[department.slug]) {
                const deptCurricula = curricula[department.slug];
                let subjectsCount = 0;
                
                // Count subjects across years and semesters
                [1, 2].forEach(year => {
                    [1, 2].forEach(semester => {
                        const subjects = deptCurricula[`year_${year}`]?.[`semester_${semester}`];
                        if (subjects) {
                            subjectsCount += subjects.length;
                        }
                    });
                });
                
                department.subjectsCount = subjectsCount;
            }
            
            // Load recent bulletins count
            let bulletinsCount = 0;
            for (let week = 1; week <= 5; week++) {
                try {
                    const bulletin = await window.utils.loadWeekBulletin(department.slug, 1, 1, week);
                    if (bulletin && Array.isArray(bulletin)) {
                        bulletinsCount += bulletin.length;
                    }
                } catch (error) {
                    // Skip missing files
                }
            }
            department.bulletinsCount = bulletinsCount;
            
            // Load alerts count
            let alertsCount = 0;
            for (let year = 1; year <= 2; year++) {
                try {
                    const alerts = await window.utils.loadAlerts(department.slug, year);
                    if (alerts && Array.isArray(alerts)) {
                        alertsCount += alerts.length;
                    }
                } catch (error) {
                    // Skip missing files
                }
            }
            department.alertsCount = alertsCount;
            
        } catch (error) {
            console.error(`Error loading details for ${department.slug}:`, error);
            // Set default values
            department.subjectsCount = 0;
            department.bulletinsCount = 0;
            department.alertsCount = 0;
        }
    }

    // Setup filter options
    setupFilters() {
        const filterContainer = document.getElementById('departmentFilters');
        if (!filterContainer) return;
        
        const filters = [
            { key: 'all', label: 'جميع الأقسام', count: this.departments.length },
            { key: 'prep', label: 'الإعدادي', count: this.departments.filter(d => d.slug === 'prep').length },
            { key: 'engineering', label: 'الهندسة', count: this.departments.filter(d => d.slug !== 'prep').length }
        ];
        
        const html = filters.map(filter => `
            <button class="filter-btn ${filter.key === this.currentFilter ? 'active' : ''}" 
                    data-filter="${filter.key}">
                ${filter.label}
                <span class="filter-count">${filter.count}</span>
            </button>
        `).join('');
        
        filterContainer.innerHTML = html;
    }

    // Setup search functionality
    setupSearch() {
        const searchInput = document.getElementById('departmentSearch');
        if (!searchInput) return;
        
        searchInput.addEventListener('input', 
            window.utils.debounce((e) => this.handleSearch(e.target.value), 300)
        );
        
        // Clear search button
        const clearBtn = document.getElementById('clearSearch');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                searchInput.value = '';
                this.handleSearch('');
            });
        }
    }

    // Setup sort functionality
    setupSort() {
        const sortSelect = document.getElementById('departmentSort');
        if (!sortSelect) return;
        
        sortSelect.addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.applySorting();
            this.renderDepartments();
        });
    }

    // Handle search
    handleSearch(query) {
        this.searchQuery = query.toLowerCase();
        this.applyFilters();
    }

    // Apply all filters
    applyFilters() {
        let filtered = [...this.departments];
        
        // Apply type filter
        if (this.currentFilter === 'prep') {
            filtered = filtered.filter(d => d.slug === 'prep');
        } else if (this.currentFilter === 'engineering') {
            filtered = filtered.filter(d => d.slug !== 'prep');
        }
        
        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(dept => 
                dept.name.toLowerCase().includes(this.searchQuery) ||
                dept.nameEn.toLowerCase().includes(this.searchQuery) ||
                (dept.description_ar && dept.description_ar.toLowerCase().includes(this.searchQuery))
            );
        }
        
        this.filteredDepartments = filtered;
        this.applySorting();
        this.renderDepartments();
        this.updateResultsCount();
    }

    // Apply sorting
    applySorting() {
        switch (this.currentSort) {
            case 'name':
                this.filteredDepartments.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
                break;
            case 'subjects':
                this.filteredDepartments.sort((a, b) => (b.subjectsCount || 0) - (a.subjectsCount || 0));
                break;
            case 'bulletins':
                this.filteredDepartments.sort((a, b) => (b.bulletinsCount || 0) - (a.bulletinsCount || 0));
                break;
            case 'alerts':
                this.filteredDepartments.sort((a, b) => (b.alertsCount || 0) - (a.alertsCount || 0));
                break;
        }
    }

    // Render departments grid
    renderDepartments() {
        const container = document.getElementById('departmentsGrid') || document.getElementById('departmentsFullGrid');
        if (!container) return;
        
        if (this.filteredDepartments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🏛️</div>
                    <h3>لا توجد أقسام</h3>
                    <p>لم يتم العثور على أقسام تطابق معايير البحث</p>
                    <button class="btn btn-primary" onclick="window.location.reload()">
                        إعادة تحميل الصفحة
                    </button>
                </div>
            `;
            return;
        }
        
        const html = this.filteredDepartments.map(dept => {
            return this.createDepartmentCard(dept);
        }).join('');
        
        container.innerHTML = html;
        
        // Apply department colors
        this.filteredDepartments.forEach(dept => {
            const card = container.querySelector(`[data-dept="${dept.slug}"]`);
            if (card) {
                window.utils.applyDepartmentColors(card, dept);
            }
        });
    }

    // Create department card with statistics
    createDepartmentCard(department) {
        return `
            <div class="department-card-detailed" data-dept="${department.slug}">
                <div class="department-card-header">
                    <div class="department-icon">
                        ${department.icon || '🏛️'}
                    </div>
                    <div class="department-info">
                        <h3 class="department-name">
                            <a href="department.html?slug=${department.slug}">
                                ${department.name}
                            </a>
                        </h3>
                        <p class="department-name-en">${department.nameEn}</p>
                    </div>
                </div>
                
                <div class="department-card-body">
                    ${department.description_ar ? `
                        <p class="department-description">${department.description_ar}</p>
                    ` : ''}
                    
                    <div class="department-stats">
                        <div class="stat-item">
                            <span class="stat-icon">📚</span>
                            <span class="stat-value">${department.subjectsCount || 0}</span>
                            <span class="stat-label">مادة دراسية</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-icon">📋</span>
                            <span class="stat-value">${department.bulletinsCount || 0}</span>
                            <span class="stat-label">نشرة أسبوعية</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-icon">🔔</span>
                            <span class="stat-value">${department.alertsCount || 0}</span>
                            <span class="stat-label">تنبيه وإعلان</span>
                        </div>
                    </div>
                </div>
                
                <div class="department-card-footer">
                    <div class="department-actions">
                        <a href="department.html?slug=${department.slug}" 
                           class="btn btn-primary">
                            عرض التفاصيل
                        </a>
                        <a href="curricula.html#${department.slug}" 
                           class="btn btn-outline">
                            المناهج
                        </a>
                        ${department.alertsCount > 0 ? `
                            <a href="alerts.html?slug=${department.slug}" 
                               class="btn btn-outline">
                                التنبيهات
                            </a>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // Render statistics
    renderStatistics() {
        const container = document.getElementById('departmentStats');
        if (!container) return;
        
        const stats = this.calculateStatistics();
        
        const html = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">🏛️</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.totalDepartments}</div>
                        <div class="stat-label">إجمالي الأقسام</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📚</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.totalSubjects}</div>
                        <div class="stat-label">إجمالي المواد</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">📋</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.totalBulletins}</div>
                        <div class="stat-label">النشرات المتوفرة</div>
                    </div>
                </div>
                
                <div class="stat-card">
                    <div class="stat-icon">🔔</div>
                    <div class="stat-content">
                        <div class="stat-number">${stats.totalAlerts}</div>
                        <div class="stat-label">التنبيهات النشطة</div>
                    </div>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
    }

    // Calculate statistics
    calculateStatistics() {
        return {
            totalDepartments: this.departments.length,
            totalSubjects: this.departments.reduce((sum, dept) => sum + (dept.subjectsCount || 0), 0),
            totalBulletins: this.departments.reduce((sum, dept) => sum + (dept.bulletinsCount || 0), 0),
            totalAlerts: this.departments.reduce((sum, dept) => sum + (dept.alertsCount || 0), 0)
        };
    }

    // Update results count
    updateResultsCount() {
        const countElement = document.getElementById('resultsCount');
        if (countElement) {
            const total = this.departments.length;
            const filtered = this.filteredDepartments.length;
            
            if (this.searchQuery || this.currentFilter !== 'all') {
                countElement.textContent = `${filtered} من ${total} قسم`;
            } else {
                countElement.textContent = `${total} قسم`;
            }
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Filter buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-btn')) {
                const filter = e.target.dataset.filter;
                this.setFilter(filter);
            }
        });
        
        // View toggle buttons
        const viewButtons = document.querySelectorAll('.view-toggle');
        viewButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const view = e.target.dataset.view;
                this.setView(view);
            });
        });
        
        // Refresh button
        const refreshBtn = document.getElementById('refreshDepartments');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshData());
        }
    }

    // Set active filter
    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            }
        });
        
        this.applyFilters();
    }

    // Set view mode
    setView(view) {
        const container = document.getElementById('departmentsGrid') || document.getElementById('departmentsFullGrid');
        if (!container) return;
        
        // Update view buttons
        document.querySelectorAll('.view-toggle').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.view === view) {
                btn.classList.add('active');
            }
        });
        
        // Update container class
        container.className = `departments-grid view-${view}`;
    }

    // Refresh data
    async refreshData() {
        try {
            window.utils.showLoading();
            
            // Clear cache
            window.utils.clearCache();
            
            // Reload data
            await this.loadDepartments();
            
            // Re-render
            this.applyFilters();
            this.renderStatistics();
            
            window.utils.showNotification('تم تحديث بيانات الأقسام بنجاح', 'success');
            
        } catch (error) {
            console.error('Error refreshing departments:', error);
            window.utils.showNotification('حدث خطأ في تحديث البيانات', 'error');
        } finally {
            window.utils.hideLoading();
        }
    }

    // Show error message
    showError(message) {
        const container = document.getElementById('departmentsGrid') || document.getElementById('departmentsFullGrid');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <h3>حدث خطأ</h3>
                    <p>${message}</p>
                    <button class="btn btn-primary" onclick="window.location.reload()">
                        إعادة المحاولة
                    </button>
                </div>
            `;
        }
    }

    // Export departments data
    exportDepartments() {
        const data = {
            departments: this.departments,
            statistics: this.calculateStatistics(),
            exportDate: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'departments-data.json';
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Print departments
    printDepartments() {
        const printContent = this.generatePrintContent();
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>أقسام اتحاد طلاب هندسة الزقازيق</title>
                <style>
                    body { font-family: 'Cairo', sans-serif; direction: rtl; }
                    .department { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; }
                    .department-name { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
                    .department-stats { margin-top: 10px; }
                    @media print { .no-print { display: none; } }
                </style>
            </head>
            <body>
                <h1>أقسام اتحاد طلاب هندسة الزقازيق</h1>
                ${printContent}
                <script>window.print();</script>
            </body>
            </html>
        `);
        
        printWindow.document.close();
    }

    // Generate print content
    generatePrintContent() {
        return this.filteredDepartments.map(dept => `
            <div class="department">
                <div class="department-name">${dept.name} (${dept.nameEn})</div>
                ${dept.description_ar ? `<p>${dept.description_ar}</p>` : ''}
                <div class="department-stats">
                    المواد: ${dept.subjectsCount || 0} • 
                    النشرات: ${dept.bulletinsCount || 0} • 
                    التنبيهات: ${dept.alertsCount || 0}
                </div>
            </div>
        `).join('');
    }
}

// Initialize departments page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on departments page
    if (document.body.classList.contains('page-departments')) {
        window.departmentsPage = new DepartmentsPage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DepartmentsPage;
}
