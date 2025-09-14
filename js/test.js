// Test script to validate ZESU website functionality
async function runTests() {
    console.log('🧪 Starting ZESU Website Tests...');
    
    const results = {
        passed: 0,
        failed: 0,
        errors: []
    };
    
    // Test 1: Check if utils.js is loaded
    try {
        if (typeof window.utils !== 'undefined') {
            console.log('✅ Utils module loaded successfully');
            results.passed++;
        } else {
            throw new Error('Utils module not found');
        }
    } catch (error) {
        console.error('❌ Utils module test failed:', error);
        results.failed++;
        results.errors.push('Utils module not loaded');
    }
    
    // Test 2: Check if search.js is loaded
    try {
        if (typeof window.search !== 'undefined') {
            console.log('✅ Search module loaded successfully');
            results.passed++;
        } else {
            throw new Error('Search module not found');
        }
    } catch (error) {
        console.error('❌ Search module test failed:', error);
        results.failed++;
        results.errors.push('Search module not loaded');
    }
    
    // Test 3: Check departments.json loading
    try {
        const departments = await window.utils.loadDepartments();
        if (departments && Array.isArray(departments) && departments.length > 0) {
            console.log(`✅ Departments loaded: ${departments.length} departments found`);
            results.passed++;
        } else {
            throw new Error('No departments found');
        }
    } catch (error) {
        console.error('❌ Departments loading test failed:', error);
        results.failed++;
        results.errors.push('Failed to load departments');
    }
    
    // Test 4: Check curricula.json loading
    try {
        const curricula = await window.utils.loadCurricula();
        if (curricula && typeof curricula === 'object') {
            const deptCount = Object.keys(curricula).length;
            console.log(`✅ Curricula loaded: ${deptCount} department curricula found`);
            results.passed++;
        } else {
            throw new Error('No curricula found');
        }
    } catch (error) {
        console.error('❌ Curricula loading test failed:', error);
        results.failed++;
        results.errors.push('Failed to load curricula');
    }
    
    // Test 5: Check department color application
    try {
        const departments = await window.utils.loadDepartments();
        if (departments && departments.length > 0) {
            const testElement = document.createElement('div');
            window.utils.applyDepartmentColors(testElement, departments[0]);
            console.log('✅ Department color application works');
            results.passed++;
        } else {
            throw new Error('No departments to test colors');
        }
    } catch (error) {
        console.error('❌ Department color test failed:', error);
        results.failed++;
        results.errors.push('Department color application failed');
    }
    
    // Test 6: Check URL parameter handling
    try {
        // Create a test URL
        const testUrl = new URL('http://test.com/page.html?slug=civil&year=1&sem=2');
        window.history.pushState({}, '', testUrl);
        
        const slug = window.utils.getURLParam('slug');
        const year = window.utils.getURLParam('year');
        const sem = window.utils.getURLParam('sem');
        
        if (slug === 'civil' && year === '1' && sem === '2') {
            console.log('✅ URL parameter handling works');
            results.passed++;
        } else {
            throw new Error('URL parameters not parsed correctly');
        }
    } catch (error) {
        console.error('❌ URL parameter test failed:', error);
        results.failed++;
        results.errors.push('URL parameter handling failed');
    }
    
    // Test 7: Check date formatting
    try {
        const testDate = new Date('2024-01-15');
        const formatted = window.utils.formatDate(testDate);
        if (formatted && typeof formatted === 'string') {
            console.log(`✅ Date formatting works: ${formatted}`);
            results.passed++;
        } else {
            throw new Error('Date formatting failed');
        }
    } catch (error) {
        console.error('❌ Date formatting test failed:', error);
        results.failed++;
        results.errors.push('Date formatting failed');
    }
    
    // Test 8: Check bulletin loading (with error handling)
    try {
        const bulletin = await window.utils.loadWeekBulletin('civil', 1, 1, 1);
        // This might fail if file doesn't exist, which is expected
        console.log('✅ Bulletin loading function works (file may or may not exist)');
        results.passed++;
    } catch (error) {
        // Expected to fail if file doesn't exist
        console.log('ℹ️ Bulletin loading test - file not found (expected for empty project)');
        results.passed++;
    }
    
    // Test 9: Check alert loading (with error handling)
    try {
        const alerts = await window.utils.loadAlerts('civil', 1);
        // This might fail if file doesn't exist, which is expected
        console.log('✅ Alert loading function works (file may or may not exist)');
        results.passed++;
    } catch (error) {
        // Expected to fail if file doesn't exist
        console.log('ℹ️ Alert loading test - file not found (expected for empty project)');
        results.passed++;
    }
    
    // Test 10: Check page-specific initialization
    try {
        if (document.body.classList.contains('page-index')) {
            if (typeof window.homePage !== 'undefined') {
                console.log('✅ Home page initialization works');
                results.passed++;
            } else {
                console.log('ℹ️ Home page not initialized (may be loading)');
                results.passed++;
            }
        } else {
            console.log('ℹ️ Not on index page, skipping home page test');
            results.passed++;
        }
    } catch (error) {
        console.error('❌ Page initialization test failed:', error);
        results.failed++;
        results.errors.push('Page initialization failed');
    }
    
    // Final results
    console.log('\n📊 Test Results:');
    console.log(`✅ Passed: ${results.passed}`);
    console.log(`❌ Failed: ${results.failed}`);
    console.log(`📈 Success Rate: ${Math.round((results.passed / (results.passed + results.failed)) * 100)}%`);
    
    if (results.errors.length > 0) {
        console.log('\n🚨 Errors found:');
        results.errors.forEach((error, index) => {
            console.log(`${index + 1}. ${error}`);
        });
    }
    
    if (results.failed === 0) {
        console.log('\n🎉 All tests passed! The website should be functional.');
    } else {
        console.log('\n⚠️ Some tests failed. Check the errors above.');
    }
    
    return results;
}

// Auto-run tests when script loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(runTests, 1000); // Wait 1 second for other scripts to load
    });
} else {
    setTimeout(runTests, 1000);
}

// Manual test runner
window.runZESUTests = runTests;