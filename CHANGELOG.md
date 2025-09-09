# Changelog

All notable changes to this project will be documented in this file.

## [0.2.0] - 2024-09-09

This version introduced several major features focused on improving workflow efficiency, bridging the gap between physical and digital records, and enhancing the user interface.

### Added

- **AI-Powered PDF Certificate Analysis**: Implemented a Genkit flow (`analyze-calibration-certificate.ts`) to automatically extract data from uploaded PDF certificates for external calibrations, pre-filling the record form to save time and reduce manual entry.
- **QR Code Label Generation**: Created a new page (`/dashboard/gauges/[id]/label`) to generate and print physical labels with QR codes that link directly to a gauge's detail page, streamlining access from the shop floor.
- **Automatic Page Refresh on Data Change**: Implemented a context-based refresh system (`RefreshProvider`) to ensure data on the gauge detail page is always current after actions like editing, blocking, or adding calibration records.
- **"Calibration Type" Column in Inventory**: Added a new "Calibration Type" column to the main inventory table (`GaugeTable`) to show whether a gauge is calibrated internally or externally at a glance.
- **Chart Value Labels**: Added numerical labels to each bar in the "Calibration Status" chart on the Overview page for immediate visibility of exact counts.
- **Application Version Display**: The application's version number from `package.json` is now displayed in the sidebar footer for easy reference.
- **Comprehensive German Localization**: Translated the entire user interface into German, including all new features, menus, and dynamic strings.

### Changed

- **Version Bump**: Increased the application version from `0.1.0` to `0.2.0` to reflect the substantial addition of new features.

## [0.1.0] - 2024-07-04

This was the initial version of the GaugeWise application, establishing the core functionality for gauge and calibration management.

### Added

- **Core Data Models**: Defined the initial data structures for Gauges, People, Corporations, and Calibration Records.
- **CRUD Operations**: Implemented the foundational create, read, update, and delete functionality for all core entities (Gauges, People, Corporations).
- **Dashboard & Inventory**: Created the main dashboard view with a searchable, sortable, and filterable table for all gauges.
- **Detail Pages**: Built detailed view pages for individual gauges, people, and corporations.
- **Calibration Management**: Added the ability to log internal and external calibration records for each gauge.
- **User Permissions**: Established a basic role-based access control system for "Admin" and "User" roles.
- **UI Foundation**: Set up the project with Next.js, React, ShadCN UI components, and Tailwind CSS, establishing the initial layout, theme, and styling.
- **Bilingual Support**: Implemented the initial framework for English and German language support.
