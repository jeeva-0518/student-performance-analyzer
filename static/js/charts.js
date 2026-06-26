/**
 * Team 6: Student Performance Analyzer
 * charts.js - Shared configurations and styling models for Chart.js canvases
 */

const CLASS_THEME_COLORS = {
    indigo: {
        solid: 'rgba(99, 102, 241, 1)',
        transparent: 'rgba(99, 102, 241, 0.65)'
    },
    emerald: {
        solid: 'rgba(16, 185, 129, 1)',
        transparent: 'rgba(16, 185, 129, 0.65)'
    },
    rose: {
        solid: 'rgba(244, 63, 94, 1)',
        transparent: 'rgba(244, 63, 94, 0.65)'
    }
};

/**
 * Standard utility to initialize customized canvas bar charts
 */
function createBarChart(canvasId, labels, data, datasetLabel, colorKey = 'indigo') {
    const ctx = document.getElementById(canvasId).getContext('2d');
    const color = CLASS_THEME_COLORS[colorKey] || CLASS_THEME_COLORS.indigo;
    
    return new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: datasetLabel,
                data: data,
                backgroundColor: color.transparent,
                borderColor: color.solid,
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}
