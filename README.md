# World Bank GDP Per Capita Explorer (1960–2025)

An interactive, high-performance data analytics web application visualizing historical trajectory, growth rates, and regional inequality of **GDP per capita (current US$)** for 217 economies over a 66-year timeline (1960 to 2025), sourced directly from the World Bank World Development Indicators (WDI).

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![Vanilla CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript ES6+](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![ECharts](https://img.shields.io/badge/Apache_ECharts-AA344D?style=flat&logo=apacheecharts&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat&logo=chartdotjs&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)

---

## 🌟 Key Visualizations & Analytics Features

### 1. 🏎️ Animated Top 15 Leaderboard Race (ECharts)
- Real-time animated bar chart race tracking the top 15 economies by GDP per capita.
- Playback controls: Play, Pause, Timeline Slider, and adjustable playback speeds (**1x, 2x, 4x**).

### 2. 📈 Multi-Country Trajectory & Comparison (Chart.js)
- Compare trajectories over time across customizable country selections.
- Instant preset chips: **Top 5 Economies**, **G7 Nations**, **BRICS**, **Asian Tigers**, and **Regional Averages**.
- Support for **Linear** and **Logarithmic** Y-axis scaling.

### 3. 📦 Regional Inequality & Wealth Dispersion BoxPlot (ECharts)
- Statistical Box & Whisker analysis for all 7 World Bank regions in the selected timeline year.
- Calculates exact **Min, Q1 (25th %), Median (Q2), Q3 (75th %), Upper Whisker**, and highlights **extreme wealth outliers** (e.g. Luxembourg, Monaco, Bermuda, Qatar).

### 4. 🔵 GDP Level vs. 10-Year CAGR Growth Rate Scatter Plot (ECharts)
- Multi-dimensional correlation between absolute wealth level (X-axis) and 10-year compound growth percentage (Y-axis).
- Togglable **Log Scale X-Axis** and region-colored bubbles sized relative to GDP level.

### 5. 🕸️ Multi-Dimensional Economy Performance Radar (ECharts)
- 5-axis economic profile comparison:
  1. **Current GDP Index**
  2. **10-Yr Growth Speed**
  3. **50-Yr Growth Surge**
  4. **Peak Proximity** (% of historical peak)
  5. **Data Reliability** (% tracked years)
- Side-by-side comparison presets: **Superpowers**, **Wealth Leaders**, **BRICS**, and **Asian Tigers**.

### 6. 🔍 Country Economic Inspector & World Bank Metadata
- Detailed single-economy profile card featuring historical peak GDP, 50-year total growth, data completeness, and official World Bank methodological notes.

### 7. 📊 Data Explorer & CSV Export
- Fully sortable and filterable dataset table with live search and region/income group dropdowns.
- One-click **CSV Export** of filtered datasets.

---

## 📁 Repository Structure

```
.
├── index.html               # Main application layout and dashboard structure
├── styles.css               # Warm & Calm glassmorphism design system
├── app.js                   # Application logic, state management, and chart engines
├── gdp_data.json            # Processed World Bank dataset (217 countries, 48 aggregates)
├── generate_json.py         # Python ETL script parsing raw World Bank CSVs into JSON
├── server.js                # Lightweight Node.js HTTP dev server (Port 8080)
├── package.json             # Node package configuration
└── API_NY.GDP.PCAP...csv    # Raw World Bank dataset CSV files
```

---

## 🚀 Quick Start & Local Running

### Prerequisites
- **Node.js** (v18+) or **Python 3.x**

### 1. Run Local HTTP Server
Run the included Node.js server:
```bash
npm start
```
*Alternatively:*
```bash
node server.js
```

### 2. View in Browser
Open your browser and navigate to:
```
http://localhost:8080
```

---

## 🔄 Data Generation & ETL Pipeline

To re-process raw World Bank CSV files into `gdp_data.json`:
```bash
python generate_json.py
```

---

## 🌐 Deploying to Netlify

### Using Netlify CLI
```bash
npx netlify deploy --prod
```
*Select `.` as the publish directory.*

---

## 📜 Dataset Citation & Attribution
Data sourced from the [World Bank World Development Indicators (WDI)](https://databank.worldbank.org/source/world-development-indicators).
- **Indicator Code**: `NY.GDP.PCAP.CD` (GDP per capita in current US$)
