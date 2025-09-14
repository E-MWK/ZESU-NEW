// Search functionality for the ZESU website
class Search {
    constructor() {
        this.searchInput = document.getElementById('globalSearch');
        this.searchResults = null;
        this.searchData = {
            departments: [],
            subjects: [],
            bulletins: [],
            alerts: []
        };
        this.isInitialized = false;
        
        this.init();
    }

    // Initialize search functionality
    init() {
        // Wait for utils to be available
        if (typeof window.utils === 'undefined') {
            setTimeout(() => this.init(), 100);
            return;
        }
        
        if (this.searchInput) {
            this.searchInput.addEventListener('input', 
                window.utils.debounce((e) => this.handleSearch(e.target.value), 300)
            );
            
            this.searchInput.addEventListener('focus', () => this.showSearchResults());
            this.searchInput.addEventListener('blur', () => {
                // Delay hiding to allow clicking on results
                setTimeout(() => this.hideSearchResults(), 200);
            });
        }
        
        // Create search results container
        this.createSearchResultsContainer();
    }

    // Create search results dropdown
    createSearchResultsContainer() {
        if (!this.searchInput) return;
        
        this.searchResults = document.createElement('div');
        this.searchResults.className = 'search-results';
        this.searchResults.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid var(--color-gray-300);
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-lg);
            max-height: 400px;
            overflow-y: auto;
            z-index: var(--z-dropdown);
            display: none;
        `;
        
        // Position relative to search input
        const searchContainer = this.searchInput.closest('.nav-search');
        if (searchContainer) {
            searchContainer.style.position = 'relative';
            searchContainer.appendChild(this.searchResults);
        }
    }

    // Load search data
    async loadSearchData() {
        if (this.isInitialized) return;
        
        try {
            window.utils.showLoading();
            
            // Load departments
            const departments = await window.utils.loadDepartments();
            this.searchData.departments = departments || [];
            
            // Load curricula for subjects
            const curricula = await window.utils.loadCurricula();
            if (curricula) {
                this.extractSubjects(curricula);
            }
            
            // Load some bulletin data (recent weeks)
            await this.loadRecentBulletins();
            
            // Load alerts
            await this.loadAllAlerts();
            
            this.isInitialized = true;
        } catch (error) {
            console.error('Error loading search data:', error);
        } finally {
            window.utils.hideLoading();
        }
    }

    // Extract subjects from curricula
    extractSubjects(curricula) {
        // Extract from prep
        if (curricula.prep) {
            ['semester_1', 'semester_2'].forEach(semester => {
                if (curricula.prep[semester]) {
                    curricula.prep[semester].forEach(subject => {
                        this.searchData.subjects.push({
                            ...subject,
                            department: 'prep',
                            departmentName: 'الإعدادي',
                            semester: semester === 'semester_1' ? 1 : 2,
                            year: 1
                        });
                    });
                }
            });
        }
        
        // Extract from other departments
        Object.entries(curricula).forEach(([deptSlug, deptData]) => {
            if (deptSlug === 'prep' || !deptData.year_1) return;
            
            [1, 2].forEach(year => {
                [1, 2].forEach(semester => {
                    const subjects = deptData[`year_${year}`]?.[`semester_${semester}`];
                    if (subjects) {
                        subjects.forEach(subject => {
                            this.searchData.subjects.push({
                                ...subject,
                                department: deptSlug,
                                departmentName: deptData.name,
                                semester,
                                year
                            });
                        });
                    }
                });
            });
        });
    }

    // Load recent bulletins for search
    async loadRecentBulletins() {
        const departments = this.searchData.departments;
        
        // Load only recent weeks (1-5) to avoid too much data
        for (let week = 1; week <= 5; week++) {
            for (const dept of departments) {
                try {
                    const bulletin = await window.utils.loadWeekBulletin(dept.slug, 1, 1, week);
                    if (bulletin && Array.isArray(bulletin)) {
                        bulletin.forEach(item => {
                            this.searchData.bulletins.push({
                                ...item,
                                department: dept.slug,
                                departmentName: dept.name,
                                week,
                                year: 1,
                                semester: 1
                            });
                        });
                    }
                } catch (error) {
                    // Silently skip missing files
                }
            }
        }
    }

    // Load all alerts for search
    async loadAllAlerts() {
        const departments = this.searchData.departments;
        
        for (const dept of departments) {
            for (let year = 1; year <= 2; year++) {
                try {
                    const alerts = await window.utils.loadAlerts(dept.slug, year);
                    if (alerts && Array.isArray(alerts)) {
                        alerts.forEach(alert => {
                            this.searchData.alerts.push({
                                ...alert,
                                department: dept.slug,
                                departmentName: dept.name,
                                year
                            });
                        });
                    }
                } catch (error) {
                    // Silently skip missing files
                }
            }
        }
    }

    // Perform search
    async handleSearch(query) {
        if (!query || query.length < 2) {
            this.hideSearchResults();
            return;
        }
        
        // Load data if not initialized
        if (!this.isInitialized) {
            await this.loadSearchData();
        }
        
        const results = this.searchInData(query.toLowerCase());
        this.displayResults(results);
    }

    // Search in all data
    searchInData(query) {
        const results = {
            departments: [],
            subjects: [],
            bulletins: [],
            alerts: []
        };
        
        // Search departments
        results.departments = this.searchData.departments.filter(dept => 
            dept.name.toLowerCase().includes(query) ||
            dept.nameEn.toLowerCase().includes(query)
        ).slice(0, 3);
        
        // Search subjects
        results.subjects = this.searchData.subjects.filter(subject =>
            subject.ar.toLowerCase().includes(query) ||
            subject.en.toLowerCase().includes(query)
        ).slice(0, 5);
        
        // Search bulletins (topics)
        results.bulletins = this.searchData.bulletins.filter(bulletin =>
            (bulletin.topics && bulletin.topics.toLowerCase().includes(query)) ||
            bulletin.subject.toLowerCase().includes(query) ||
            bulletin.subjectEn.toLowerCase().includes(query)
        ).slice(0, 5);
        
        // Search alerts
        results.alerts = this.searchData.alerts.filter(alert =>
            alert.title.toLowerCase().includes(query) ||
            alert.subject_ar.toLowerCase().includes(query) ||
            alert.subject_en.toLowerCase().includes(query)
        ).slice(0, 3);
        
        return results;
    }

    // Display search results
    displayResults(results) {
        if (!this.searchResults) return;
        
        const totalResults = Object.values(results).reduce((sum, arr) => sum + arr.length, 0);
        
        if (totalResults === 0) {
            this.searchResults.innerHTML = `
                <div class="search-no-results" style="padding: var(--space-4); text-align: center; color: var(--color-gray-500);">
                    لا توجد نتائج
                </div>
            `;
        } else {
            let html = '';
            
            // Departments
            if (results.departments.length > 0) {
                html += '<div class="search-section">';
                html += '<div class="search-section-title" style="padding: var(--space-2) var(--space-4); font-weight: 600; background: var(--color-gray-50); color: var(--color-gray-700);">الأقسام</div>';
                results.departments.forEach(dept => {
                    html += `
                        <a href="department.html?slug=${dept.slug}" class="search-result-item" style="display: block; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-gray-100); text-decoration: none; color: inherit;">
                            <div style="font-weight: 600;">${dept.name}</div>
                            <div style="font-size: var(--font-size-sm); color: var(--color-gray-600); font-family: var(--font-latin);">${dept.nameEn}</div>
                        </a>
                    `;
                });
                html += '</div>';
            }
            
            // Subjects
            if (results.subjects.length > 0) {
                html += '<div class="search-section">';
                html += '<div class="search-section-title" style="padding: var(--space-2) var(--space-4); font-weight: 600; background: var(--color-gray-50); color: var(--color-gray-700);">المواد</div>';
                results.subjects.forEach(subject => {
                    html += `
                        <a href="curricula.html#${subject.department}" class="search-result-item" style="display: block; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-gray-100); text-decoration: none; color: inherit;">
                            <div style="font-weight: 600;">${subject.ar}</div>
                            <div style="font-size: var(--font-size-sm); color: var(--color-gray-600);">
                                ${subject.departmentName} • السنة ${subject.year} • الفصل ${subject.semester}
                            </div>
                        </a>
                    `;
                });
                html += '</div>';
            }
            
            // Bulletins
            if (results.bulletins.length > 0) {
                html += '<div class="search-section">';
                html += '<div class="search-section-title" style="padding: var(--space-2) var(--space-4); font-weight: 600; background: var(--color-gray-50); color: var(--color-gray-700);">النشرات</div>';
                results.bulletins.forEach(bulletin => {
                    html += `
                        <a href="week.html?slug=${bulletin.department}&year=${bulletin.year}&sem=${bulletin.semester}&week=${bulletin.week}" class="search-result-item" style="display: block; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-gray-100); text-decoration: none; color: inherit;">
                            <div style="font-weight: 600;">${bulletin.subject}</div>
                            <div style="font-size: var(--font-size-sm); color: var(--color-gray-600);">
                                ${bulletin.departmentName} • الأسبوع ${bulletin.week}
                                ${bulletin.topics ? ` • ${bulletin.topics.substring(0, 50)}...` : ''}
                            </div>
                        </a>
                    `;
                });
                html += '</div>';
            }
            
            // Alerts
            if (results.alerts.length > 0) {
                html += '<div class="search-section">';
                html += '<div class="search-section-title" style="padding: var(--space-2) var(--space-4); font-weight: 600; background: var(--color-gray-50); color: var(--color-gray-700);">التنبيهات</div>';
                results.alerts.forEach(alert => {
                    html += `
                        <a href="alerts.html?slug=${alert.department}&year=${alert.year}" class="search-result-item" style="display: block; padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-gray-100); text-decoration: none; color: inherit;">
                            <div style="font-weight: 600;">${alert.title}</div>
                            <div style="font-size: var(--font-size-sm); color: var(--color-gray-600);">
                                ${alert.subject_ar} • ${window.utils.formatDate(alert.date)}
                            </div>
                        </a>
                    `;
                });
                html += '</div>';
            }
            
            this.searchResults.innerHTML = html;
        }
        
        this.showSearchResults();
    }

    // Show search results dropdown
    showSearchResults() {
        if (this.searchResults) {
            this.searchResults.style.display = 'block';
        }
    }

    // Hide search results dropdown
    hideSearchResults() {
        if (this.searchResults) {
            this.searchResults.style.display = 'none';
        }
    }

    // Clear search
    clearSearch() {
        if (this.searchInput) {
            this.searchInput.value = '';
            this.hideSearchResults();
        }
    }

    // Department-specific search
    async searchInDepartment(deptSlug, query) {
        if (!query || query.length < 2) return [];
        
        const dept = await window.utils.getDepartment(deptSlug);
        if (!dept) return [];
        
        const results = [];
        
        // Search in department subjects
        const curricula = await window.utils.loadCurricula();
        if (curricula && curricula[deptSlug]) {
            [1, 2].forEach(year => {
                [1, 2].forEach(semester => {
                    const subjects = curricula[deptSlug][`year_${year}`]?.[`semester_${semester}`];
                    if (subjects) {
                        subjects.forEach(subject => {
                            if (subject.ar.toLowerCase().includes(query.toLowerCase()) ||
                                subject.en.toLowerCase().includes(query.toLowerCase())) {
                                results.push({
                                    type: 'subject',
                                    ...subject,
                                    year,
                                    semester
                                });
                            }
                        });
                    }
                });
            });
        }
        
        // Search in department bulletins
        for (let week = 1; week <= 15; week++) {
            try {
                const bulletin = await window.utils.loadWeekBulletin(deptSlug, 1, 1, week);
                if (bulletin && Array.isArray(bulletin)) {
                    bulletin.forEach(item => {
                        if ((item.topics && item.topics.toLowerCase().includes(query.toLowerCase())) ||
                            item.subject.toLowerCase().includes(query.toLowerCase()) ||
                            item.subjectEn.toLowerCase().includes(query.toLowerCase())) {
                            results.push({
                                type: 'bulletin',
                                ...item,
                                week
                            });
                        }
                    });
                }
            } catch (error) {
                // Skip missing files
            }
        }
        
        // Search in department alerts
        for (let year = 1; year <= 2; year++) {
            try {
                const alerts = await window.utils.loadAlerts(deptSlug, year);
                if (alerts && Array.isArray(alerts)) {
                    alerts.forEach(alert => {
                        if (alert.title.toLowerCase().includes(query.toLowerCase()) ||
                            alert.subject_ar.toLowerCase().includes(query.toLowerCase()) ||
                            alert.subject_en.toLowerCase().includes(query.toLowerCase())) {
                            results.push({
                                type: 'alert',
                                ...alert,
                                year
                            });
                        }
                    });
                }
            } catch (error) {
                // Skip missing files
            }
        }
        
        return results;
    }
}

// Global search function for button clicks
async function performSearch() {
    const searchInput = document.getElementById('globalSearch');
    if (searchInput && searchInput.value.trim()) {
        // Focus the search input to show results
        searchInput.focus();
        
        // Trigger search if not already triggered
        if (window.search) {
            await window.search.handleSearch(searchInput.value.trim());
        }
    }
}

// Create global instance
window.search = new Search();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Search;
}