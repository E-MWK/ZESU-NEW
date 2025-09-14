// Core utilities for the ZESU website
class Utils {
    constructor() {
        this.departments = null;
        this.curricula = null;
        this.cache = new Map();
        this.loadingOverlay = document.getElementById('loadingOverlay');
    }

    // Show/Hide loading overlay
    showLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.add('active');
        }
    }

    hideLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.remove('active');
        }
    }

    // Get URL parameters
    getUrlParams() {
        const params = new URLSearchParams(window.location.search);
        return {
            slug: params.get('slug'),
            year: params.get('year'),
            sem: params.get('sem'),
            week: params.get('week')
        };
    }

    // Get a single URL parameter (compat helper)
    getURLParam(key) {
        const params = new URLSearchParams(window.location.search);
        return params.get(key);
    }

    // Set URL parameters without page reload
    setUrlParams(params) {
        const url = new URL(window.location);
        Object.entries(params).forEach(([key, value]) => {
            if (value) {
                url.searchParams.set(key, value);
            } else {
                url.searchParams.delete(key);
            }
        });
        history.pushState({}, '', url);
    }

    // Load JSON file with caching
    async loadJSON(path) {
        if (this.cache.has(path)) {
            return this.cache.get(path);
        }

        try {
            const response = await fetch(path);
            if (!response.ok) {
                throw new Error(`Failed to load ${path}: ${response.status}`);
            }
            const data = await response.json();
            this.cache.set(path, data);
            return data;
        } catch (error) {
            console.error('Error loading JSON:', error);
            // Helpful hint if opened directly from filesystem
            if (window && window.location && window.location.protocol === 'file:') {
                if (!this._fileProtocolNotified) {
                    this._fileProtocolNotified = true;
                    try { this.showNotification('Please run the site via a local server (file:// blocks fetch).', 'warning'); } catch {}
                }
            }
            return null;
        }
    }

    // Load departments data
    async loadDepartments() {
        if (!this.departments) {
            this.departments = await this.loadJSON('data/departments.json');
        }
        return this.departments;
    }

    // Load curricula data
    async loadCurricula() {
        if (!this.curricula) {
            this.curricula = await this.loadJSON('data/curricula.json');
        }
        return this.curricula;
    }

    // Get department by slug
    async getDepartment(slug) {
        const departments = await this.loadDepartments();
        return departments?.find(dept => dept.slug === slug);
    }

    // Apply department colors (supports multiple call styles)
    // Usage:
    //   applyDepartmentColors(dept)
    //   applyDepartmentColors(element, dept)
    //   applyDepartmentColors(element, dept, 'border' | 'text' | 'background')
    applyDepartmentColors(targetOrDept, maybeDept, mode = 'border') {
        const isDeptOnly = targetOrDept && targetOrDept.slug;
        const dept = isDeptOnly ? targetOrDept : maybeDept;
        const target = isDeptOnly ? null : targetOrDept;
        if (!dept) return;

        // Support gradient as string or object
        const grad = dept.gradient || {};
        const accent = typeof grad === 'string' ? dept.color : (grad.end || dept.color);

        // Set CSS variables for global theming
        const root = document.documentElement;
        root.style.setProperty('--dept-color', dept.color);
        root.style.setProperty('--dept-accent', accent);

        // Apply to department hero background if present
        const deptHero = document.querySelector('.department-hero');
        if (deptHero) {
            const endColor = accent;
            deptHero.style.background = `linear-gradient(135deg, ${dept.color} 0%, ${endColor} 100%)`;
        }

        // Apply inline to a specific target if provided
        if (target instanceof HTMLElement) {
            if (mode === 'border') target.style.borderColor = dept.color;
            else if (mode === 'text') target.style.color = dept.color;
            else if (mode === 'background') target.style.backgroundColor = dept.color;
        }

        // Convenience: apply to items marked with data-dept
        document.querySelectorAll(`[data-dept="${dept.slug}"]`).forEach(el => {
            el.style.borderColor = dept.color;
        });

        // Apply to any class containing dept-color (text emphasis)
        document.querySelectorAll('[class*="dept-color"]').forEach(el => {
            el.style.color = dept.color;
        });
    }

    // Format date for display
    formatDate(dateString) {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(date);
    }

    // Format time for display
    formatTime(timeString) {
        const [hours, minutes] = timeString.split(':');
        const date = new Date();
        date.setHours(parseInt(hours), parseInt(minutes));
        return new Intl.DateTimeFormat('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).format(date);
    }

    // Get relative time (e.g., "منذ ساعتين")
    getRelativeTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = (now - date) / (1000 * 60 * 60);

        if (diffInHours < 1) {
            return 'منذ قليل';
        } else if (diffInHours < 24) {
            return `منذ ${Math.floor(diffInHours)} ساعة`;
        } else if (diffInHours < 24 * 7) {
            const days = Math.floor(diffInHours / 24);
            return `منذ ${days} ${days === 1 ? 'يوم' : 'أيام'}`;
        } else {
            return this.formatDate(dateString);
        }
    }

    // Load bulletin data for specific week
    async loadWeekBulletin(slug, year, sem, week) {
        const path = `data/bulletins/${slug}_${year}_${sem}_${week}.json`;
        return await this.loadJSON(path);
    }

    // Load alerts for department and year
    async loadAlerts(slug, year) {
        const path = `data/alerts/${slug}_${year}.json`;
        return await this.loadJSON(path);
    }

    // Get subjects for department, year and semester
    async getSubjects(slug, year, semester) {
        const curricula = await this.loadCurricula();
        
        if (slug === 'prep') {
            return curricula.prep[`semester_${semester}`] || [];
        }
        
        const deptData = curricula[slug];
        if (!deptData) return [];
        
        return deptData[`year_${year}`]?.[`semester_${semester}`] || [];
    }

    // Create department card HTML
    createDepartmentCard(dept, options = {}) {
        const { showDescription = false, linkUrl = `department.html?slug=${dept.slug}`, className = '' } = options;
        return `
            <a href="${linkUrl}" class="dept-card ${className}" data-slug="${dept.slug}" data-dept="${dept.slug}">
                <div class="dept-card-icon" style="color: ${dept.color}">${dept.icon || ''}</div>
                <h3 class="dept-card-title" style="color: ${dept.color}">${dept.name}</h3>
                <p class="dept-card-subtitle">${dept.nameEn || ''}</p>
                ${showDescription && dept.description ? `<p class="dept-card-description">${dept.description}</p>` : ''}
            </a>
        `;
    }

    // Create week card HTML
    createWeekCard(weekNum, dept, hasContent = false) {
        const params = this.getUrlParams();
        const currentYear = params.year || '1';
        const currentSem = params.sem || '1';
        
        return `
            <a href="week.html?slug=${dept.slug}&year=${currentYear}&sem=${currentSem}&week=${weekNum}" 
               class="week-card" style="border-color: ${dept.color}">
                <div class="week-number" style="color: ${dept.color}">الأسبوع ${weekNum}</div>
                <div class="week-info">
                    ${hasContent ? 'يحتوي على روابط' : 'لا توجد روابط بعد'}
                </div>
            </a>
        `;
    }

    // Create subject card HTML
    createSubjectCard(subject, dept) {
        const hasTopics = subject.topics && subject.topics.trim();
        const hasLinks = subject.links && subject.links.length > 0;
        
        return `
            <div class="subject-card">
                <div class="subject-header">
                    <h3 class="subject-title">${subject.subject}</h3>
                    <p class="subject-subtitle">${subject.subjectEn}</p>
                </div>
                ${hasTopics ? `
                    <div class="subject-topics">
                        <strong>المواضيع:</strong> ${subject.topics}
                    </div>
                ` : ''}
                <div class="subject-links">
                    ${hasLinks ? 
                        subject.links.map(link => `
                            <a href="${link}" target="_blank" class="link-btn" style="background-color: ${dept.color}">
                                رابط
                            </a>
                        `).join('') :
                        '<span class="no-links">لا توجد روابط حتى الآن</span>'
                    }
                </div>
            </div>
        `;
    }

    // Create alert card HTML
    createAlertCard(alert, dept) {
        const alertColors = {
            quiz: '#F59E0B',
            midterm: '#EF4444',
            final: '#DC2626'
        };
        
        const alertLabels = {
            quiz: 'كويز',
            midterm: 'نصف الفصل',
            final: 'نهائي'
        };
        
        const alertColor = alertColors[alert.type] || dept.color;
        
        return `
            <div class="alert-card" style="border-left-color: ${alertColor}">
                <div class="alert-header">
                    <span class="alert-type" style="background-color: ${alertColor}">
                        ${alertLabels[alert.type] || alert.type}
                    </span>
                    <span class="alert-date">${this.formatDate(alert.date)}</span>
                </div>
                <h3 class="alert-title">${alert.title}</h3>
                <p class="alert-subject">${alert.subject_ar} • ${alert.subject_en}</p>
                <div class="alert-details">
                    <span>📅 ${this.formatDate(alert.date)}</span>
                    <span>🕐 ${this.formatTime(alert.start)} - ${this.formatTime(alert.end)}</span>
                    <span>📍 ${alert.room}</span>
                </div>
                ${alert.notes ? `<p class="alert-notes">${alert.notes}</p>` : ''}
                <div class="alert-actions">
                    ${alert.link ? `
                        <a href="${alert.link}" target="_blank" class="alert-link" style="background-color: ${alertColor}">
                            Google Form
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // Create breadcrumb HTML
    createBreadcrumb(items) {
        return items.map((item, index) => {
            if (index === items.length - 1) {
                return `<span>${item.text}</span>`;
            } else {
                return `<a href="${item.href}">${item.text}</a><span class="breadcrumb-separator">←</span>`;
            }
        }).join('');
    }

    // Show error message
    showError(message) {
        console.error(message);
        // You can implement a toast notification here
    }

    // Clear in-memory caches (departments, curricula, fetch cache)
    clearCache() {
        try { this.cache && this.cache.clear && this.cache.clear(); } catch {}
        this.departments = null;
        this.curricula = null;
    }

    // Lightweight notification helper (non-intrusive, no CSS changes)
    showNotification(message, type = 'info') {
        const toast = document.createElement('div');
        const colors = {
            info: '#0ea5e9',
            success: '#16a34a',
            error: '#dc2626',
            warning: '#f59e0b'
        };
        toast.textContent = message;
        toast.style.position = 'fixed';
        toast.style.right = '16px';
        toast.style.bottom = '16px';
        toast.style.padding = '10px 14px';
        toast.style.borderRadius = '8px';
        toast.style.color = '#fff';
        toast.style.background = colors[type] || colors.info;
        toast.style.boxShadow = '0 6px 20px rgba(0,0,0,0.15)';
        toast.style.zIndex = '9999';
        toast.style.fontSize = '14px';
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.transition = 'opacity 300ms ease-out, transform 300ms ease-out';
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(8px)';
            setTimeout(() => toast.remove(), 350);
        }, 1800);
    }

    // Mobile navigation toggle
    initMobileNav() {
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                navMenu.classList.toggle('active');
            });
            
            // Close menu when clicking outside
            document.addEventListener('click', (e) => {
                if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
                    navMenu.classList.remove('active');
                }
            });
        }
    }

    // Initialize common functionality
    init() {
        this.initMobileNav();
        
        // Set active nav link
        const currentPage = window.location.pathname.split('/').pop();
        document.querySelectorAll('.nav-link').forEach(link => {
            const href = link.getAttribute('href');
            if (href === currentPage || (currentPage === '' && href === 'index.html')) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    // Debounce function for search
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Scroll to top
    scrollToTop() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    // Get academic year (for future use)
    getCurrentAcademicYear() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth(); // 0-based
        
        // Academic year starts in September (month 8)
        if (month >= 8) {
            return `${year}-${year + 1}`;
        } else {
            return `${year - 1}-${year}`;
        }
    }
}

// Create global instance
window.utils = new Utils();

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.utils.init();
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Utils;
}
