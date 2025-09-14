// Home page functionality for ZESU website
class HomePage {
    constructor() {
        this.departments = [];
        this.latestBulletins = [];
        this.recentAlerts = [];
        this.isLoading = false;
        
        this.init();
    }

    // Initialize home page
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
            
            // Render components
            this.renderDepartmentsGrid();
            this.renderLatestBulletins();
            this.renderRecentAlerts();
            this.renderQuickAccess();
            
            // Setup interactions
            this.setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing home page:', error);
            this.showError('حدث خطأ في تحميل البيانات');
        } finally {
            this.isLoading = false;
            window.utils.hideLoading();
        }
    }

    // Load all required data
    async loadData() {
        // Load departments
        this.departments = await window.utils.loadDepartments();
        
        // Load latest bulletins from recent weeks
        await this.loadLatestBulletins();
        
        // Load recent alerts
        await this.loadRecentAlerts();
    }

    // Load latest bulletins from all departments
    async loadLatestBulletins() {
        const bulletins = [];
        
        // Check recent weeks (1-3) for any bulletins
        for (let week = 1; week <= 3; week++) {
            for (const dept of this.departments) {
                try {
                    const weekBulletin = await window.utils.loadWeekBulletin(dept.slug, 1, 1, week);
                    if (weekBulletin && Array.isArray(weekBulletin)) {
                        weekBulletin.forEach(item => {
                            bulletins.push({
                                ...item,
                                department: dept.slug,
                                departmentName: dept.name,
                                departmentColor: dept.color,
                                week,
                                year: 1,
                                semester: 1
                            });
                        });
                    }
                } catch (error) {
                    // Skip missing files
                }
            }
        }
        
        // Sort by week (latest first) and take top 6
        this.latestBulletins = bulletins
            .sort((a, b) => b.week - a.week)
            .slice(0, 6);
    }

    // Load recent alerts from all departments
    async loadRecentAlerts() {
        const alerts = [];
        
        for (const dept of this.departments) {
            for (let year = 1; year <= 2; year++) {
                try {
                    const deptAlerts = await window.utils.loadAlerts(dept.slug, year);
                    if (deptAlerts && Array.isArray(deptAlerts)) {
                        deptAlerts.forEach(alert => {
                            alerts.push({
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
        
        // Sort by date (latest first) and take top 5
        this.recentAlerts = alerts
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
    }

    // Render departments grid
    renderDepartmentsGrid() {
        const container = document.getElementById('departmentsGrid');
        if (!container) return;
        
        const html = this.departments.map(dept => {
            return window.utils.createDepartmentCard(dept, {
                showDescription: true,
                linkUrl: `department.html?slug=${dept.slug}`,
                className: 'department-card-home'
            });
        }).join('');
        
        container.innerHTML = html;
        
        // Apply department colors
        this.departments.forEach(dept => {
            const card = container.querySelector(`[data-dept="${dept.slug}"]`);
            if (card) {
                window.utils.applyDepartmentColors(card, dept);
            }
        });
    }

    // Render latest bulletins section
    renderLatestBulletins() {
        const container = document.getElementById('latestBulletins');
        if (!container || this.latestBulletins.length === 0) {
            if (container) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <h3>لا توجد نشرات حديثة</h3>
                        <p>سيتم عرض النشرات الأسبوعية هنا عند توفرها</p>
                    </div>
                `;
            }
            return;
        }
        
        const html = this.latestBulletins.map(bulletin => `
            <div class="bulletin-card" data-dept="${bulletin.department}">
                <div class="bulletin-card-header">
                    <div class="bulletin-subject">
                        <h4>${bulletin.subject}</h4>
                        <p class="bulletin-subject-en">${bulletin.subjectEn}</p>
                    </div>
                    <div class="bulletin-meta">
                        <span class="bulletin-week">الأسبوع ${bulletin.week}</span>
                        <span class="bulletin-department">${bulletin.departmentName}</span>
                    </div>
                </div>
                
                ${bulletin.topics ? `
                    <div class="bulletin-topics">
                        <strong>الموضوعات:</strong> ${bulletin.topics}
                    </div>
                ` : ''}
                
                ${bulletin.resources ? `
                    <div class="bulletin-resources">
                        <strong>المصادر:</strong> ${bulletin.resources}
                    </div>
                ` : ''}
                
                <div class="bulletin-card-footer">
                    <a href="week.html?slug=${bulletin.department}&year=${bulletin.year}&sem=${bulletin.semester}&week=${bulletin.week}" 
                       class="btn btn-outline">
                        عرض التفاصيل
                    </a>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = html;
        
        // Apply department colors to cards
        this.latestBulletins.forEach(bulletin => {
            const card = container.querySelector(`[data-dept="${bulletin.department}"]`);
            if (card) {
                const dept = this.departments.find(d => d.slug === bulletin.department);
                if (dept) {
                    window.utils.applyDepartmentColors(card, dept, 'border');
                }
            }
        });
    }

    // Render recent alerts section
    renderRecentAlerts() {
        const container = document.getElementById('recentAlerts');
        if (!container || this.recentAlerts.length === 0) {
            if (container) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔔</div>
                        <h3>لا توجد تنبيهات حديثة</h3>
                        <p>سيتم عرض التنبيهات والإعلانات هنا عند توفرها</p>
                    </div>
                `;
            }
            return;
        }
        
        const html = this.recentAlerts.map(alert => `
            <div class="alert-card alert-${alert.type}" data-dept="${alert.department}">
                <div class="alert-header">
                    <div class="alert-type-icon">
                        ${this.getAlertIcon(alert.type)}
                    </div>
                    <div class="alert-info">
                        <h4>${alert.title}</h4>
                        <div class="alert-meta">
                            <span class="alert-subject">${alert.subject_ar}</span>
                            <span class="alert-date">${window.utils.formatDate(alert.date)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="alert-content">
                    <p>${alert.description}</p>
                </div>
                
                <div class="alert-footer">
                    <span class="alert-department">${alert.departmentName}</span>
                    <a href="alerts.html?slug=${alert.department}&year=${alert.year}" 
                       class="btn btn-sm">
                        عرض كافة التنبيهات
                    </a>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = html;
        
        // Apply department colors to cards
        this.recentAlerts.forEach(alert => {
            const card = container.querySelector(`[data-dept="${alert.department}"]`);
            if (card) {
                const dept = this.departments.find(d => d.slug === alert.department);
                if (dept) {
                    window.utils.applyDepartmentColors(card, dept, 'accent');
                }
            }
        });
    }

    // Get alert icon based on type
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

    // Render quick access section
    renderQuickAccess() {
        const container = document.getElementById('quickAccess');
        if (!container) return;
        
        const quickLinks = [
            {
                title: 'الأقسام',
                description: 'تصفح جميع الأقسام الهندسية',
                icon: '🏛️',
                url: 'departments.html',
                color: 'var(--color-primary-500)'
            },
            {
                title: 'المناهج الدراسية',
                description: 'استعراض المواد والمقررات',
                icon: '📚',
                url: 'curricula.html',
                color: 'var(--color-secondary-500)'
            },
            {
                title: 'النشرات الأسبوعية',
                description: 'متابعة النشرات والمحاضرات',
                icon: '📋',
                url: 'departments.html',
                color: 'var(--color-accent-500)'
            },
            {
                title: 'التنبيهات والإعلانات',
                description: 'آخر الأخبار والإعلانات المهمة',
                icon: '🔔',
                url: 'alerts.html',
                color: 'var(--color-warning-500)'
            }
        ];
        
        const html = quickLinks.map(link => `
            <a href="${link.url}" class="quick-access-card">
                <div class="quick-access-icon" style="color: ${link.color}">
                    ${link.icon}
                </div>
                <div class="quick-access-content">
                    <h4>${link.title}</h4>
                    <p>${link.description}</p>
                </div>
                <div class="quick-access-arrow">←</div>
            </a>
        `).join('');
        
        container.innerHTML = html;
    }

    // Setup event listeners
    setupEventListeners() {
        // Refresh button
        const refreshBtn = document.getElementById('refreshContent');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refreshContent());
        }
        
        // Department filter buttons
        const filterButtons = document.querySelectorAll('.department-filter');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const deptSlug = e.target.dataset.dept;
                this.filterByDepartment(deptSlug);
            });
        });
    }

    // Refresh content
    async refreshContent() {
        try {
            window.utils.showLoading();
            
            // Clear caches
            window.utils.clearCache();
            
            // Reload data
            await this.loadData();
            
            // Re-render components
            this.renderLatestBulletins();
            this.renderRecentAlerts();
            
            window.utils.showNotification('تم تحديث المحتوى بنجاح', 'success');
            
        } catch (error) {
            console.error('Error refreshing content:', error);
            window.utils.showNotification('حدث خطأ في تحديث المحتوى', 'error');
        } finally {
            window.utils.hideLoading();
        }
    }

    // Filter content by department
    filterByDepartment(deptSlug) {
        if (!deptSlug || deptSlug === 'all') {
            // Show all
            this.renderLatestBulletins();
            this.renderRecentAlerts();
            return;
        }
        
        // Filter bulletins
        const filteredBulletins = this.latestBulletins.filter(b => b.department === deptSlug);
        this.renderFilteredBulletins(filteredBulletins);
        
        // Filter alerts
        const filteredAlerts = this.recentAlerts.filter(a => a.department === deptSlug);
        this.renderFilteredAlerts(filteredAlerts);
        
        // Update active filter
        document.querySelectorAll('.department-filter').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.dept === deptSlug) {
                btn.classList.add('active');
            }
        });
    }

    // Render filtered bulletins
    renderFilteredBulletins(bulletins) {
        const container = document.getElementById('latestBulletins');
        if (!container) return;
        
        if (bulletins.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <h3>لا توجد نشرات لهذا القسم</h3>
                    <p>لم يتم العثور على نشرات حديثة لهذا القسم</p>
                </div>
            `;
            return;
        }
        
        // Use the same rendering logic but with filtered data
        const originalBulletins = this.latestBulletins;
        this.latestBulletins = bulletins;
        this.renderLatestBulletins();
        this.latestBulletins = originalBulletins;
    }

    // Render filtered alerts
    renderFilteredAlerts(alerts) {
        const container = document.getElementById('recentAlerts');
        if (!container) return;
        
        if (alerts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔔</div>
                    <h3>لا توجد تنبيهات لهذا القسم</h3>
                    <p>لم يتم العثور على تنبيهات حديثة لهذا القسم</p>
                </div>
            `;
            return;
        }
        
        // Use the same rendering logic but with filtered data
        const originalAlerts = this.recentAlerts;
        this.recentAlerts = alerts;
        this.renderRecentAlerts();
        this.recentAlerts = originalAlerts;
    }

    // Show error message
    showError(message) {
        const hero = document.querySelector('.hero');
        if (hero) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message';
            errorDiv.style.cssText = `
                background: var(--color-error-50);
                border: 1px solid var(--color-error-200);
                color: var(--color-error-700);
                padding: var(--space-4);
                border-radius: var(--radius-md);
                margin-top: var(--space-4);
                text-align: center;
            `;
            errorDiv.textContent = message;
            hero.appendChild(errorDiv);
        }
    }

    // Get statistics for hero section
    getStatistics() {
        return {
            totalDepartments: this.departments.length,
            totalBulletins: this.latestBulletins.length,
            totalAlerts: this.recentAlerts.length,
            activeWeeks: new Set(this.latestBulletins.map(b => b.week)).size
        };
    }
}

// Initialize home page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on index page
    if (document.body.classList.contains('page-index')) {
        window.homePage = new HomePage();
    }
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HomePage;
}