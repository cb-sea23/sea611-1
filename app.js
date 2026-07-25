/**
 * World Bank GDP Explorer - Main Application Script
 * Redesigned for Warm & Calm Aesthetic with 21st.dev Motion Engine
 */

let gdpData = null;
let currentYear = 2024;
let isPlaying = false;
let playInterval = null;
let playbackSpeed = 500;

// Track previous values for 21st.dev Number Ticker animations
let prevKpis = {
    globalAvg: 0,
    topCountry: 0,
    growthLeader: 0,
    highIncome: 0
};

// Charts
let ebarRace = null;
let lineChart = null;
let incomePieChart = null;
let regionalLineChart = null;
let deepDiveChart = null;
let eBoxplot = null;
let eScatter = null;
let eRadar = null;
let scatterUseLogScale = true;

// Table state
let filteredCountries = [];
let currentPage = 1;
const pageSize = 15;
let sortColumn = '2024';
let sortAscending = false;

// Presets
const PRESETS = {
    top5: ['USA', 'CHE', 'NOR', 'LUX', 'SGP'],
    g7: ['USA', 'JPN', 'DEU', 'GBR', 'FRA', 'ITA', 'CAN'],
    brics: ['BRA', 'RUS', 'IND', 'CHN', 'ZAF'],
    tigers: ['HKG', 'SGP', 'KOR', 'TWN'],
    regional: []
};

// Warm & Calm Harmonious Palette for Regions
const REGION_COLORS = {
    "East Asia & Pacific": "#E07A5F",      // Warm Terracotta
    "Europe & Central Asia": "#81B29A",    // Soft Sage
    "Latin America & Caribbean": "#F2CC8F",// Warm Amber
    "Middle East & North Africa": "#E0A96D",// Clay Rose
    "North America": "#D97706",            // Deep Ochre
    "South Asia": "#E27354",               // Soft Coral
    "Sub-Saharan Africa": "#9CA3AF"         // Soft Dusk
};

// -------------------------------------------------------------
// 21st.dev Motion Number Ticker Interpolation Engine
// -------------------------------------------------------------
function animateNumber(element, startVal, endVal, duration = 450, formatter = (v) => v.toLocaleString()) {
    if (!element) return;
    if (isNaN(startVal)) startVal = 0;
    if (isNaN(endVal)) endVal = 0;

    const startTime = performance.now();

    function step(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = startVal + (endVal - startVal) * easeOut;

        element.textContent = formatter(current);

        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            element.textContent = formatter(endVal);
        }
    }

    requestAnimationFrame(step);
}

function formatCurrency(val) {
    if (val === null || val === undefined || isNaN(val)) return 'N/A';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0
    }).format(val);
}

function formatPercent(val) {
    if (val === null || val === undefined || isNaN(val)) return 'N/A';
    const prefix = val >= 0 ? '+' : '';
    return prefix + val.toFixed(1) + '%';
}

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
    lucide.createIcons();

    try {
        const response = await fetch('gdp_data.json');
        gdpData = await response.json();

        initFilters();
        initKpis();
        initBarRaceChart();
        initLineChart();
        initDistributionCharts();
        initBoxPlotChart();
        initScatterChart();
        initRadarChart();
        initDeepDive('USA');
        initTable();
        setupEventListeners();

        lucide.createIcons();
    } catch (err) {
        console.error("Failed to load GDP data:", err);
    }
});

// -------------------------------------------------------------
// KPI Cards Updates with Motion Ticker
// -------------------------------------------------------------
function initKpis() {
    updateKpisForYear(currentYear, false);
}

function updateKpisForYear(yr, animate = true) {
    document.querySelectorAll('.active-year').forEach(el => el.textContent = yr);

    const countryVals = gdpData.countries
        .map(c => c.time_series[yr])
        .filter(v => v !== null && v !== undefined)
        .sort((a, b) => a - b);

    let medianVal = 0;
    if (countryVals.length > 0) {
        const midIdx = Math.floor(countryVals.length / 2);
        medianVal = countryVals.length % 2 !== 0 ? countryVals[midIdx] : (countryVals[midIdx - 1] + countryVals[midIdx]) / 2;
        
        const elem = document.getElementById('kpiGlobalAvg');
        if (animate) {
            animateNumber(elem, prevKpis.globalAvg, medianVal, 400, formatCurrency);
        } else {
            elem.textContent = formatCurrency(medianVal);
        }
        prevKpis.globalAvg = medianVal;
        document.getElementById('kpiGlobalAvgSub').textContent = `Median in ${yr} across ${countryVals.length} nations`;
    }

    const sortedCountries = [...gdpData.countries]
        .filter(c => c.time_series[yr] !== null && c.time_series[yr] !== undefined)
        .sort((a, b) => b.time_series[yr] - a.time_series[yr]);

    if (sortedCountries.length > 0) {
        const top = sortedCountries[0];
        const topVal = top.time_series[yr];
        const elem = document.getElementById('kpiTopCountry');
        
        if (animate) {
            animateNumber(elem, prevKpis.topCountry, topVal, 400, formatCurrency);
        } else {
            elem.textContent = formatCurrency(topVal);
        }
        prevKpis.topCountry = topVal;
        document.getElementById('kpiTopCountryName').textContent = `${top.name} (${top.code})`;
    }

    let maxGrowth = -1;
    let growthLeader = null;

    gdpData.countries.forEach(c => {
        const vStart = c.time_series['1970'];
        const vCurr = c.time_series[yr];
        if (vStart && vCurr && vStart > 0) {
            const growth = ((vCurr - vStart) / vStart) * 100;
            if (growth > maxGrowth) {
                maxGrowth = growth;
                growthLeader = c;
            }
        }
    });

    if (growthLeader) {
        const elem = document.getElementById('kpiGrowthLeader');
        if (animate) {
            animateNumber(elem, prevKpis.growthLeader, maxGrowth, 400, formatPercent);
        } else {
            elem.textContent = formatPercent(maxGrowth);
        }
        prevKpis.growthLeader = maxGrowth;
        document.getElementById('kpiGrowthLeaderName').textContent = `${growthLeader.name} (1970-${yr})`;
    }

    const highIncomeCount = gdpData.countries.filter(c => c.income_group === "High income").length;
    const elemHigh = document.getElementById('kpiHighIncomeCount');
    if (animate) {
        animateNumber(elemHigh, prevKpis.highIncome, highIncomeCount, 400, (v) => Math.round(v).toString());
    } else {
        elemHigh.textContent = highIncomeCount;
    }
    prevKpis.highIncome = highIncomeCount;
}

// -------------------------------------------------------------
// Bar Chart Race (ECharts) - Warm Palette
// -------------------------------------------------------------
function initBarRaceChart() {
    const chartDom = document.getElementById('barRaceChart');
    ebarRace = echarts.init(chartDom);
    updateBarRaceChart(currentYear);
}

function updateBarRaceChart(yr) {
    document.getElementById('raceYearBadge').textContent = yr;

    const dataYr = gdpData.countries
        .filter(c => c.time_series[yr] !== null && c.time_series[yr] !== undefined)
        .map(c => ({
            name: c.name,
            code: c.code,
            value: c.time_series[yr],
            region: c.region
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 15)
        .reverse();

    const option = {
        grid: { top: 10, bottom: 30, left: 140, right: 90 },
        xAxis: {
            type: 'value',
            axisLabel: {
                color: '#8C827A',
                formatter: (val) => '$' + (val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val)
            },
            splitLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.07)' } }
        },
        yAxis: {
            type: 'category',
            data: dataYr.map(item => item.name),
            axisLabel: { color: '#F5F2EB', fontSize: 11, fontWeight: '600', fontFamily: 'Plus Jakarta Sans' },
            axisLine: { show: false }
        },
        series: [{
            realtimeSort: true,
            name: 'GDP per capita',
            type: 'bar',
            data: dataYr.map(item => ({
                value: item.value,
                itemStyle: {
                    color: REGION_COLORS[item.region] || '#E07A5F',
                    borderRadius: [0, 8, 8, 0]
                }
            })),
            label: {
                show: true,
                position: 'right',
                valueAnimation: true,
                formatter: (params) => formatCurrency(params.value),
                color: '#E07A5F',
                fontWeight: '700',
                fontSize: 11,
                fontFamily: 'Lora'
            },
            animationDuration: 250,
            animationDurationUpdate: 250,
            animationEasing: 'cubicOut',
            animationEasingUpdate: 'cubicOut'
        }]
    };

    ebarRace.setOption(option);
}

// -------------------------------------------------------------
// Line Chart Trajectory (Chart.js) - Warm Palette
// -------------------------------------------------------------
function initLineChart() {
    const ctx = document.getElementById('lineChart').getContext('2d');
    
    const select = document.getElementById('countrySelect');
    gdpData.countries.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.textContent = `${c.name} (${c.code})`;
        select.appendChild(opt);
    });

    lineChart = new Chart(ctx, {
        type: 'line',
        data: { labels: gdpData.years, datasets: [] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { labels: { color: '#F5F2EB', font: { family: 'Plus Jakarta Sans', weight: '600' } } },
                tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}` } }
            },
            scales: {
                x: { ticks: { color: '#8C827A', maxTicksLimit: 12 }, grid: { color: 'rgba(242, 204, 143, 0.05)' } },
                y: { ticks: { color: '#8C827A', callback: (val) => '$' + val.toLocaleString() }, grid: { color: 'rgba(242, 204, 143, 0.05)' } }
            }
        }
    });

    loadPreset('top5');
}

function loadPreset(presetKey) {
    if (presetKey === 'regional') {
        const datasets = Object.keys(gdpData.regional_averages).map((r) => ({
            label: r,
            data: gdpData.years.map(y => gdpData.regional_averages[r][y]),
            borderColor: REGION_COLORS[r] || '#E07A5F',
            borderWidth: 2.5,
            tension: 0.35,
            pointRadius: 0
        }));

        lineChart.data.datasets = datasets;
        lineChart.update();
        return;
    }

    const countryCodes = PRESETS[presetKey] || [];
    if (!countryCodes.length) return;

    const select = document.getElementById('countrySelect');
    Array.from(select.options).forEach(opt => {
        opt.selected = countryCodes.includes(opt.value);
    });

    updateLineChartFromSelect();
}

function updateLineChartFromSelect() {
    const select = document.getElementById('countrySelect');
    const selectedCodes = Array.from(select.selectedOptions).map(opt => opt.value);
    const colors = ['#E07A5F', '#81B29A', '#F2CC8F', '#E0A96D', '#D97706', '#E27354', '#9CA3AF'];

    const datasets = selectedCodes.map((code, idx) => {
        const country = gdpData.countries.find(c => c.code === code) || gdpData.aggregates.find(a => a.code === code);
        if (!country) return null;

        return {
            label: country.name,
            data: gdpData.years.map(y => country.time_series[y]),
            borderColor: colors[idx % colors.length],
            backgroundColor: colors[idx % colors.length] + '18',
            borderWidth: 2.5,
            tension: 0.35,
            pointRadius: 0
        };
    }).filter(d => d !== null);

    lineChart.data.datasets = datasets;
    lineChart.update();
}

// -------------------------------------------------------------
// Distribution Charts (Income & Regional)
// -------------------------------------------------------------
function initDistributionCharts() {
    const incomeCounts = {};
    gdpData.countries.forEach(c => {
        if (c.income_group) {
            incomeCounts[c.income_group] = (incomeCounts[c.income_group] || 0) + 1;
        }
    });

    const ctxIncome = document.getElementById('incomePieChart').getContext('2d');
    incomePieChart = new Chart(ctxIncome, {
        type: 'doughnut',
        data: {
            labels: Object.keys(incomeCounts),
            datasets: [{
                data: Object.values(incomeCounts),
                backgroundColor: ['#81B29A', '#E07A5F', '#F2CC8F', '#E0A96D'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right', labels: { color: '#F5F2EB', font: { family: 'Plus Jakarta Sans', size: 11 } } }
            }
        }
    });

    const ctxRegion = document.getElementById('regionalLineChart').getContext('2d');
    const regionalDatasets = gdpData.regions.map(r => ({
        label: r,
        data: gdpData.years.map(y => gdpData.regional_averages[r][y]),
        borderColor: REGION_COLORS[r] || '#E07A5F',
        borderWidth: 2.5,
        tension: 0.35,
        pointRadius: 0
    }));

    regionalLineChart = new Chart(ctxRegion, {
        type: 'line',
        data: { labels: gdpData.years, datasets: regionalDatasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#8C827A', boxWidth: 12, font: { size: 10 } } },
                tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.raw)}` } }
            },
            scales: {
                x: { ticks: { color: '#8C827A', maxTicksLimit: 10 }, grid: { color: 'rgba(242, 204, 143, 0.05)' } },
                y: { ticks: { color: '#8C827A', callback: (v) => '$' + v.toLocaleString() }, grid: { color: 'rgba(242, 204, 143, 0.05)' } }
            }
        }
    });
}

// -------------------------------------------------------------
// BoxPlot & Distribution Whisker Engine (ECharts)
// -------------------------------------------------------------
function computeBoxPlotStats(arr) {
    const sorted = arr.filter(v => v !== null && v !== undefined && !isNaN(v)).sort((a, b) => a - b);
    if (sorted.length === 0) return { box: [0, 0, 0, 0, 0], outliers: [] };
    
    function quantile(data, q) {
        const pos = (data.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        if (data[base + 1] !== undefined) {
            return data[base] + rest * (data[base + 1] - data[base]);
        }
        return data[base];
    }
    
    const min = sorted[0];
    const q1 = quantile(sorted, 0.25);
    const median = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const max = sorted[sorted.length - 1];
    
    const iqr = q3 - q1;
    const lowerWhisker = Math.max(min, q1 - 1.5 * iqr);
    const upperWhisker = Math.min(max, q3 + 1.5 * iqr);
    
    const box = [lowerWhisker, q1, median, q3, upperWhisker];
    const outliers = sorted.filter(v => v < lowerWhisker || v > upperWhisker);
    
    return { box, outliers };
}

function initBoxPlotChart() {
    const chartDom = document.getElementById('boxplotChart');
    if (!chartDom) return;
    eBoxplot = echarts.init(chartDom);
    updateBoxPlotChart(currentYear);
}

function updateBoxPlotChart(yr) {
    if (!eBoxplot) return;
    const badge = document.getElementById('boxplotYearBadge');
    if (badge) badge.textContent = yr;

    const regions = gdpData.regions;
    const boxData = [];
    const outlierData = [];

    regions.forEach((r, idx) => {
        const regionCountries = gdpData.countries.filter(c => c.region === r);
        const vals = regionCountries.map(c => c.time_series[yr]).filter(v => v !== null && v !== undefined);
        const stats = computeBoxPlotStats(vals);
        boxData.push(stats.box);

        stats.outliers.forEach(v => {
            const country = regionCountries.find(c => c.time_series[yr] === v);
            outlierData.push([idx, v, country ? country.name : 'Outlier']);
        });
    });

    const isDark = document.body.classList.contains('dark-theme');
    const option = {
        tooltip: {
            trigger: 'item',
            axisPointer: { type: 'shadow' },
            formatter: (params) => {
                if (params.seriesType === 'boxplot') {
                    const rName = regions[params.dataIndex];
                    const v = params.data;
                    return `<strong>${rName} (${yr})</strong><br/>` +
                        `Upper Whisker: ${formatCurrency(v[5])}<br/>` +
                        `Q3 (75th %): ${formatCurrency(v[4])}<br/>` +
                        `Median (Q2): ${formatCurrency(v[3])}<br/>` +
                        `Q1 (25th %): ${formatCurrency(v[2])}<br/>` +
                        `Lower Whisker: ${formatCurrency(v[1])}`;
                } else if (params.seriesType === 'scatter') {
                    const rName = regions[params.data[0]];
                    return `<strong>Extreme Outlier in ${rName}</strong><br/>${params.data[2]}: ${formatCurrency(params.data[1])}`;
                }
            }
        },
        grid: { left: '12%', right: '6%', bottom: '22%', top: '10%' },
        xAxis: {
            type: 'category',
            data: regions,
            axisLabel: { color: isDark ? '#C5BCB3' : '#5C524C', interval: 0, rotate: 20, fontSize: 10, fontFamily: 'Plus Jakarta Sans' },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'value',
            name: 'GDP/Capita ($)',
            nameTextStyle: { color: isDark ? '#8C827A' : '#5C524C' },
            axisLabel: { color: isDark ? '#8C827A' : '#5C524C', formatter: (val) => '$' + (val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val) },
            splitLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.08)' } }
        },
        series: [
            {
                name: 'Boxplot',
                type: 'boxplot',
                data: boxData,
                itemStyle: {
                    borderColor: '#E07A5F',
                    borderWidth: 2,
                    color: 'rgba(224, 122, 95, 0.2)',
                    color0: 'rgba(129, 178, 154, 0.2)'
                }
            },
            {
                name: 'Outliers',
                type: 'scatter',
                data: outlierData,
                itemStyle: { color: '#F2CC8F' },
                symbolSize: 7
            }
        ]
    };

    eBoxplot.setOption(option);
}

// -------------------------------------------------------------
// Scatter & Growth Correlation Engine (ECharts)
// -------------------------------------------------------------
function initScatterChart() {
    const chartDom = document.getElementById('scatterChart');
    if (!chartDom) return;
    eScatter = echarts.init(chartDom);
    
    const toggleBtn = document.getElementById('scatterLogToggleBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            scatterUseLogScale = !scatterUseLogScale;
            toggleBtn.textContent = scatterUseLogScale ? 'Log X Scale' : 'Linear X Scale';
            toggleBtn.classList.toggle('active', scatterUseLogScale);
            updateScatterChart(currentYear);
        });
    }

    updateScatterChart(currentYear);
}

function updateScatterChart(yr) {
    if (!eScatter) return;

    const prevYr = Math.max(1960, yr - 10);
    const seriesByRegion = {};
    gdpData.regions.forEach(r => { seriesByRegion[r] = []; });

    gdpData.countries.forEach(c => {
        const currVal = c.time_series[yr];
        const oldVal = c.time_series[prevYr];

        if (currVal !== null && currVal !== undefined && oldVal !== null && oldVal !== undefined && oldVal > 0) {
            const growth10Yr = ((currVal - oldVal) / oldVal) * 100;
            const region = c.region || 'Other';
            if (!seriesByRegion[region]) seriesByRegion[region] = [];

            seriesByRegion[region].push({
                name: c.name,
                code: c.code,
                value: [currVal, Math.min(growth10Yr, 400)],
                actualGrowth: growth10Yr,
                region: region
            });
        }
    });

    const isDark = document.body.classList.contains('dark-theme');
    const seriesList = Object.keys(seriesByRegion).map(r => ({
        name: r,
        type: 'scatter',
        data: seriesByRegion[r],
        symbolSize: (val) => Math.max(8, Math.min(26, Math.sqrt(val[0] / 350))),
        itemStyle: {
            color: REGION_COLORS[r] || '#E07A5F',
            opacity: 0.8
        }
    }));

    const option = {
        tooltip: {
            formatter: (params) => {
                const d = params.data;
                if (!d) return '';
                return `<strong>${d.name} (${d.code})</strong><br/>` +
                    `Region: ${d.region}<br/>` +
                    `GDP (${yr}): ${formatCurrency(d.value[0])}<br/>` +
                    `10-Yr Growth (${prevYr}–${yr}): ${formatPercent(d.actualGrowth)}`;
            }
        },
        legend: {
            bottom: 0,
            textStyle: { color: isDark ? '#C5BCB3' : '#5C524C', fontSize: 10 },
            itemWidth: 10,
            itemHeight: 10
        },
        grid: { left: '12%', right: '6%', top: '10%', bottom: '22%' },
        xAxis: {
            type: scatterUseLogScale ? 'log' : 'value',
            name: 'GDP per Capita ($)',
            nameLocation: 'middle',
            nameGap: 25,
            nameTextStyle: { color: isDark ? '#8C827A' : '#5C524C' },
            axisLabel: { color: isDark ? '#8C827A' : '#5C524C', formatter: (val) => '$' + (val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val) },
            splitLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.08)' } }
        },
        yAxis: {
            type: 'value',
            name: '10-Yr CAGR (%)',
            nameTextStyle: { color: isDark ? '#8C827A' : '#5C524C' },
            axisLabel: { color: isDark ? '#8C827A' : '#5C524C', formatter: (v) => v + '%' },
            splitLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.08)' } }
        },
        series: seriesList
    };

    eScatter.setOption(option, true);
}

// -------------------------------------------------------------
// Multi-Dimensional Economy Radar Engine (ECharts)
// -------------------------------------------------------------
function initRadarChart() {
    const chartDom = document.getElementById('radarChart');
    if (!chartDom) return;
    eRadar = echarts.init(chartDom);

    document.querySelectorAll('.radar-preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.radar-preset-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            const codes = chip.dataset.countries.split(',');
            updateRadarChart(codes);
        });
    });

    updateRadarChart(['USA', 'CHN', 'DEU', 'IND', 'JPN']);
}

function updateRadarChart(countryCodes) {
    if (!eRadar) return;

    const countries = countryCodes
        .map(code => gdpData.countries.find(c => c.code === code))
        .filter(c => c !== undefined);

    if (!countries.length) return;

    const colors = ['#E07A5F', '#81B29A', '#F2CC8F', '#E0A96D', '#D97706'];

    const radarSeriesData = countries.map((c, idx) => {
        const curr = c.time_series['2024'] || 0;
        const v2014 = c.time_series['2014'] || curr;
        const v1970 = c.time_series['1970'] || curr;

        const g10 = v2014 > 0 ? ((curr - v2014) / v2014) * 100 : 0;
        const g50 = v1970 > 0 ? ((curr - v1970) / v1970) * 100 : 0;

        let peak = 0;
        Object.values(c.time_series).forEach(v => { if (v && v > peak) peak = v; });
        const peakRatio = peak > 0 ? (curr / peak) * 100 : 0;
        const completeness = (c.data_points_count / 66) * 100;

        const scoreGdp = Math.min(100, (curr / 80000) * 100);
        const scoreG10 = Math.min(100, Math.max(0, (g10 / 150) * 100));
        const scoreG50 = Math.min(100, Math.max(0, (g50 / 2000) * 100));
        const scorePeak = Math.min(100, peakRatio);
        const scoreComp = Math.min(100, completeness);

        return {
            name: c.name,
            value: [
                Math.round(scoreGdp),
                Math.round(scoreG10),
                Math.round(scoreG50),
                Math.round(scorePeak),
                Math.round(scoreComp)
            ],
            itemStyle: { color: colors[idx % colors.length] },
            areaStyle: { opacity: 0.25, color: colors[idx % colors.length] }
        };
    });

    const isDark = document.body.classList.contains('dark-theme');

    const option = {
        tooltip: { trigger: 'item' },
        legend: {
            bottom: 0,
            textStyle: { color: isDark ? '#C5BCB3' : '#5C524C', fontSize: 11 }
        },
        radar: {
            indicator: [
                { name: 'Current GDP Index', max: 100 },
                { name: '10-Yr Growth Speed', max: 100 },
                { name: '50-Yr Growth Surge', max: 100 },
                { name: 'Peak Proximity', max: 100 },
                { name: 'Data Reliability', max: 100 }
            ],
            shape: 'polygon',
            splitNumber: 4,
            axisName: { color: isDark ? '#F5F2EB' : '#2C2523', fontSize: 11, fontWeight: '600' },
            splitLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.15)' } },
            splitArea: { areaStyle: { color: isDark ? ['rgba(28, 25, 23, 0.3)', 'rgba(38, 34, 31, 0.3)'] : ['rgba(255, 255, 255, 0.4)', 'rgba(240, 235, 225, 0.4)'] } },
            axisLine: { lineStyle: { color: 'rgba(242, 204, 143, 0.15)' } }
        },
        series: [{
            type: 'radar',
            data: radarSeriesData
        }]
    };

    eRadar.setOption(option, true);
}

// -------------------------------------------------------------
// Deep Dive Country Inspector
// -------------------------------------------------------------
function initDeepDive(code) {
    const select = document.getElementById('deepDiveCountrySelect');
    select.innerHTML = '';
    gdpData.countries.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.textContent = c.name;
        if (c.code === code) opt.selected = true;
        select.appendChild(opt);
    });

    updateDeepDive(code);
}

function updateDeepDive(code) {
    const country = gdpData.countries.find(c => c.code === code) || gdpData.countries[0];

    document.getElementById('ddCountryName').textContent = country.name;
    document.getElementById('ddCountryCode').textContent = country.code;
    document.getElementById('ddRegion').innerHTML = `<i data-lucide="map-pin"></i> ${country.region || 'Aggregate'}`;
    document.getElementById('ddIncome').innerHTML = `<i data-lucide="dollar-sign"></i> ${country.income_group || 'N/A'}`;

    const latestVal = country.time_series['2024'] || country.latest_val;
    const elemLatest = document.getElementById('ddLatestGdp');
    animateNumber(elemLatest, 0, latestVal, 400, formatCurrency);

    let peakVal = 0;
    let peakYr = 'N/A';
    Object.entries(country.time_series).forEach(([y, v]) => {
        if (v && v > peakVal) {
            peakVal = v;
            peakYr = y;
        }
    });
    document.getElementById('ddPeakGdp').textContent = `${formatCurrency(peakVal)} (${peakYr})`;

    const v1970 = country.time_series['1970'];
    if (v1970 && latestVal) {
        const g = ((latestVal - v1970) / v1970) * 100;
        document.getElementById('ddTotalGrowth').textContent = formatPercent(g);
    } else {
        document.getElementById('ddTotalGrowth').textContent = 'N/A';
    }

    document.getElementById('ddDataPoints').textContent = `${country.data_points_count} / 66 Years`;
    document.getElementById('ddSpecialNotes').textContent = country.special_notes || "No special methodological or exchange rate notes logged by the World Bank for this economy.";

    const ctx = document.getElementById('deepDiveChart').getContext('2d');
    if (deepDiveChart) deepDiveChart.destroy();

    deepDiveChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: gdpData.years,
            datasets: [{
                label: `${country.name} GDP per capita`,
                data: gdpData.years.map(y => country.time_series[y]),
                borderColor: '#E07A5F',
                backgroundColor: 'rgba(224, 122, 95, 0.12)',
                fill: true,
                borderWidth: 3,
                tension: 0.35,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: (ctx) => formatCurrency(ctx.raw) } }
            },
            scales: {
                x: { ticks: { color: '#8C827A', maxTicksLimit: 8 }, grid: { display: false } },
                y: { ticks: { color: '#8C827A', callback: (v) => '$' + v.toLocaleString() }, grid: { color: 'rgba(242, 204, 143, 0.05)' } }
            }
        }
    });

    lucide.createIcons();
}

// -------------------------------------------------------------
// Table Explorer & Filters
// -------------------------------------------------------------
function initFilters() {
    const regionSelect = document.getElementById('regionFilterSelect');
    gdpData.regions.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        regionSelect.appendChild(opt);
    });

    const incomeSelect = document.getElementById('incomeFilterSelect');
    gdpData.income_groups.forEach(ig => {
        const opt = document.createElement('option');
        opt.value = ig;
        opt.textContent = ig;
        incomeSelect.appendChild(opt);
    });
}

function initTable() {
    filteredCountries = [...gdpData.countries];
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';

    const searchVal = document.getElementById('tableSearchInput').value.toLowerCase().trim();
    const regionVal = document.getElementById('regionFilterSelect').value;
    const incomeVal = document.getElementById('incomeFilterSelect').value;

    let items = gdpData.countries.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(searchVal) || c.code.toLowerCase().includes(searchVal);
        const matchesRegion = !regionVal || c.region === regionVal;
        const matchesIncome = !incomeVal || c.income_group === incomeVal;
        return matchesSearch && matchesRegion && matchesIncome;
    });

    items.sort((a, b) => {
        let valA = a[sortColumn];
        let valB = b[sortColumn];

        if (sortColumn === '1970' || sortColumn === '2000' || sortColumn === '2024') {
            valA = a.time_series[sortColumn] || 0;
            valB = b.time_series[sortColumn] || 0;
        } else if (sortColumn === 'growth') {
            const a0 = a.time_series['1970'], a1 = a.time_series['2024'];
            const b0 = b.time_series['1970'], b1 = b.time_series['2024'];
            valA = (a0 && a1) ? ((a1 - a0) / a0) : -999;
            valB = (b0 && b1) ? ((b1 - b0) / b0) : -999;
        }

        if (valA < valB) return sortAscending ? -1 : 1;
        if (valA > valB) return sortAscending ? 1 : -1;
        return 0;
    });

    filteredCountries = items;
    const totalPages = Math.ceil(items.length / pageSize) || 1;
    if (currentPage > totalPages) currentPage = 1;

    const startIdx = (currentPage - 1) * pageSize;
    const pageItems = items.slice(startIdx, startIdx + pageSize);

    pageItems.forEach(c => {
        const tr = document.createElement('tr');
        const v1970 = c.time_series['1970'];
        const v2000 = c.time_series['2000'];
        const v2024 = c.time_series['2024'];
        
        let growthStr = 'N/A';
        if (v1970 && v2024) {
            const g = ((v2024 - v1970) / v1970) * 100;
            growthStr = formatPercent(g);
        }

        tr.innerHTML = `
            <td><strong>${c.name}</strong></td>
            <td><code style="background: rgba(224,122,95,0.12); color:#E07A5F; padding: 2px 6px; border-radius:4px;">${c.code}</code></td>
            <td>${c.region}</td>
            <td>${c.income_group}</td>
            <td>${formatCurrency(v1970)}</td>
            <td>${formatCurrency(v2000)}</td>
            <td><strong>${formatCurrency(v2024)}</strong></td>
            <td style="color: ${growthStr.startsWith('+') ? '#81B29A' : '#E07A5F'}; font-weight:700;">${growthStr}</td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick="inspectCountry('${c.code}')">
                    Inspect
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('tableInfo').textContent = `Showing ${items.length ? startIdx + 1 : 0} to ${Math.min(startIdx + pageSize, items.length)} of ${items.length} entries`;
    
    const pagContainer = document.getElementById('paginationControls');
    pagContainer.innerHTML = '';

    for (let p = 1; p <= totalPages; p++) {
        if (p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2)) {
            const btn = document.createElement('button');
            btn.className = `page-btn ${p === currentPage ? 'active' : ''}`;
            btn.textContent = p;
            btn.onclick = () => { currentPage = p; renderTable(); };
            pagContainer.appendChild(btn);
        }
    }
}

function inspectCountry(code) {
    document.getElementById('deepDiveCountrySelect').value = code;
    updateDeepDive(code);
    document.getElementById('countryDeepDiveSection').scrollIntoView({ behavior: 'smooth' });
}

function exportCSV() {
    if (!filteredCountries.length) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Country Name,Country Code,Region,Income Group,1970,2000,2024\n";

    filteredCountries.forEach(c => {
        const row = [
            `"${c.name}"`,
            `"${c.code}"`,
            `"${c.region}"`,
            `"${c.income_group}"`,
            c.time_series['1970'] || '',
            c.time_series['2000'] || '',
            c.time_series['2024'] || ''
        ].join(",");
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `gdp_per_capita_filtered_${currentYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// -------------------------------------------------------------
// Event Listeners & Controls
// -------------------------------------------------------------
function setupEventListeners() {
    const slider = document.getElementById('yearSlider');
    slider.addEventListener('input', (e) => {
        currentYear = parseInt(e.target.value);
        document.getElementById('selectedYearDisplay').textContent = currentYear;
        updateKpisForYear(currentYear, true);
        updateBarRaceChart(currentYear);
        updateBoxPlotChart(currentYear);
        updateScatterChart(currentYear);
    });

    const playBtn = document.getElementById('playPauseBtn');
    playBtn.addEventListener('click', () => {
        if (isPlaying) {
            pauseRace();
        } else {
            startRace();
        }
    });

    document.querySelectorAll('.speed-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.speed-pill-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            playbackSpeed = parseInt(btn.dataset.speed);
            if (isPlaying) {
                pauseRace();
                startRace();
            }
        });
    });

    document.getElementById('countrySelect').addEventListener('change', updateLineChartFromSelect);

    document.querySelectorAll('.preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.preset-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            loadPreset(chip.dataset.preset);
        });
    });

    document.getElementById('scaleLinearBtn').addEventListener('click', () => {
        document.getElementById('scaleLinearBtn').classList.add('active');
        document.getElementById('scaleLogBtn').classList.remove('active');
        lineChart.options.scales.y.type = 'linear';
        lineChart.update();
    });

    document.getElementById('scaleLogBtn').addEventListener('click', () => {
        document.getElementById('scaleLogBtn').classList.add('active');
        document.getElementById('scaleLinearBtn').classList.remove('active');
        lineChart.options.scales.y.type = 'logarithmic';
        lineChart.update();
    });

    document.getElementById('deepDiveCountrySelect').addEventListener('change', (e) => {
        updateDeepDive(e.target.value);
    });

    document.getElementById('tableSearchInput').addEventListener('input', () => { currentPage = 1; renderTable(); });
    document.getElementById('regionFilterSelect').addEventListener('change', () => { currentPage = 1; renderTable(); });
    document.getElementById('incomeFilterSelect').addEventListener('change', () => { currentPage = 1; renderTable(); });

    document.querySelectorAll('.data-table th[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
            const col = th.dataset.sort;
            if (sortColumn === col) {
                sortAscending = !sortAscending;
            } else {
                sortColumn = col;
                sortAscending = false;
            }
            renderTable();
        });
    });

    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        document.getElementById('themeIcon').setAttribute('data-lucide', isDark ? 'moon' : 'sun');
        lucide.createIcons();

        updateBoxPlotChart(currentYear);
        updateScatterChart(currentYear);
        const activeRadarChip = document.querySelector('.radar-preset-chip.active');
        if (activeRadarChip) updateRadarChart(activeRadarChip.dataset.countries.split(','));
    });
}

window.addEventListener('resize', () => {
    if (ebarRace) ebarRace.resize();
    if (eBoxplot) eBoxplot.resize();
    if (eScatter) eScatter.resize();
    if (eRadar) eRadar.resize();
});

function startRace() {
    isPlaying = true;
    document.getElementById('playText').textContent = 'Pause';
    document.getElementById('playIcon').setAttribute('data-lucide', 'pause');
    document.querySelector('.timeline-bar').classList.add('is-playing');
    lucide.createIcons();

    playInterval = setInterval(() => {
        if (currentYear >= 2025) {
            currentYear = 1960;
        } else {
            currentYear++;
        }
        document.getElementById('yearSlider').value = currentYear;
        document.getElementById('selectedYearDisplay').textContent = currentYear;
        updateKpisForYear(currentYear, true);
        updateBarRaceChart(currentYear);
        updateBoxPlotChart(currentYear);
        updateScatterChart(currentYear);
    }, playbackSpeed);
}

function pauseRace() {
    isPlaying = false;
    document.getElementById('playText').textContent = 'Play Race';
    document.getElementById('playIcon').setAttribute('data-lucide', 'play');
    document.querySelector('.timeline-bar').classList.remove('is-playing');
    lucide.createIcons();
    if (playInterval) clearInterval(playInterval);
}
