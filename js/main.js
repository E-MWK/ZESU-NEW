// Main initialization script for ZESU website
// This script manages the loading order and initialization of all components

(function() {
    'use strict';
    
    // Global initialization flag
    window.ZESUInitialized = false;
    
    // Initialize based on current page
    function initializePage() {
        const body = document.body;
        
        try {
            // Check if utils is available
            if (typeof window.utils === 'undefined') {
                console.error('Utils module not loaded');
                return;
            }
            
            // Initialize search functionality (global)
            if (typeof window.Search !== 'undefined') {
                window.search = new window.Search();
            }
            
            // Initialize page-specific functionality
            if (body.classList.contains('page-index')) {
                if (typeof window.HomePage !== 'undefined') {
                    window.homePage = new window.HomePage();
                }
            } else if (body.classList.contains('page-departments')) {
                if (typeof window.DepartmentsPage !== 'undefined') {
                    window.departmentsPage = new window.DepartmentsPage();
                }
            } else if (body.classList.contains('page-department')) {
                if (typeof window.DepartmentPage !== 'undefined') {
                    window.departmentPage = new window.DepartmentPage();
                }
            } else if (body.classList.contains('page-year')) {
                if (typeof window.YearPage !== 'undefined') {
                    window.yearPage = new window.YearPage();
                }
            } else if (body.classList.contains('page-week')) {
                if (typeof window.WeekPage !== 'undefined') {
                    window.weekPage = new window.WeekPage();
                }
            } else if (body.classList.contains('page-curricula')) {
                if (typeof window.CurriculaPage !== 'undefined') {
                    window.curriculaPage = new window.CurriculaPage();
                }
            } else if (body.classList.contains('page-alerts')) {
                if (typeof window.AlertsPage !== 'undefined') {
                    window.alertsPage = new window.AlertsPage();
                }
            }
            
            window.ZESUInitialized = true;
            console.log('✅ ZESU website initialized successfully');
            
        } catch (error) {
            console.error('❌ Error initializing ZESU website:', error);
        }
    }
    
    // Wait for DOM and all scripts to load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            // Small delay to ensure all scripts are loaded
            setTimeout(initializePage, 100);
        });
    } else {
        setTimeout(initializePage, 100);
    }
    
    // Add global error handler
    window.addEventListener('error', function(event) {
        console.error('ZESU Website Error:', event.error);
    });
    
    // Add unhandled promise rejection handler
    window.addEventListener('unhandledrejection', function(event) {
        console.error('ZESU Website Promise Rejection:', event.reason);
    });
    
})();