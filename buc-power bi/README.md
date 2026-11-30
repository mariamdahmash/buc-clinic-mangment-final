"# buc" 
"# buc" 
BUC – Data Quality Dashboard
A Power BI dashboard for reviewing data-quality indicators and summarizing the current state of records in the BUC dataset.
Project Overview
This project contains a Power BI report (buc.pbix) designed to provide a quick overview of record quality and database capacity. The report brings key indicators together in one dashboard to make the current data situation easier to understand.
Dashboard Contents
The report includes the following visuals and indicators:
- Total Database Capacity – a KPI card showing the total capacity value.
- Current Records – a KPI card showing the current-records value.
- Clean Records – a gauge visual for the clean-records indicator (the report labels this metric Clean Records (Min 15%)).
- Record Quality Distribution – a bar chart showing the percentage distribution by category, including Clean Records and Incomplete Records.
- Data Availability Note – a note in the report explains that clinic and time-period data is currently unavailable because patient/clinic records are not being entered regularly and the computers in doctors' offices are not being used.
Tools & Technologies
- Microsoft Power BI Desktop – report development and visualization.
- Power BI report format (.pbix) – the dashboard is provided as a Power BI project file.
Getting Started
1. Download or clone this repository.
2. Install Power BI Desktop.
3. Open buc.pbix in Power BI Desktop.
4. Explore the dashboard visuals and available filters.
5. If the report's underlying data source requires updating, configure the appropriate source in Power BI and refresh the data.
Repository Structure
BUC/
├── buc.pbix
└── README.md
Notes
- The dashboard is delivered as a .pbix file; use Power BI Desktop to view and interact with it.
- The source data and refresh configuration are not documented separately in this repository. Please review the data model and data-source settings in Power BI Desktop before attempting to refresh the report.
- KPI values and percentages should be interpreted according to the definitions and data included in the report.
Language
Some dashboard labels and explanatory text are in Arabic.
