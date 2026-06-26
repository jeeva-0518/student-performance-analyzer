/**
 * Team 6: Student Performance Analyzer
 * main.js - Client-side interactive helpers, spreadsheet uploads & interactive tables
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log('Student Performance Analyzer - Team 6 UI Initialized');
    initTableSorting();
});

/**
 * Enable dynamic column-based alphabetical or numerical sorting of student tables.
 */
function initTableSorting() {
    const tables = document.querySelectorAll('table');
    tables.forEach(table => {
        const headers = table.querySelectorAll('th');
        headers.forEach((header, index) => {
            // Only make headers with readable names sortable
            if (header.innerText.trim() !== '') {
                header.classList.add('cursor-pointer', 'select-none', 'hover:bg-slate-100');
                header.addEventListener('click', () => {
                    sortTable(table, index);
                });
            }
        });
    });
}

function sortTable(table, colIndex) {
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    const isNumeric = colIndex > 0; // Assuming name is col 0, others are numbers or grade cells
    
    // Determine sort direction
    let dir = table.getAttribute('data-sort-dir') === 'asc' ? 'desc' : 'asc';
    table.setAttribute('data-sort-dir', dir);
    
    rows.sort((a, b) => {
        const cellA = a.children[colIndex].innerText.trim().replace('%', '');
        const cellB = b.children[colIndex].innerText.trim().replace('%', '');
        
        if (isNumeric) {
            const numA = parseFloat(cellA);
            const numB = parseFloat(cellB);
            if (!isNaN(numA) && !isNaN(numB)) {
                return dir === 'asc' ? numA - numB : numB - numA;
            }
        }
        return dir === 'asc' 
            ? cellA.localeCompare(cellB) 
            : cellB.localeCompare(cellA);
    });
    
    // Clear and append sorted rows
    tbody.innerHTML = '';
    rows.forEach(row => tbody.appendChild(row));
}
