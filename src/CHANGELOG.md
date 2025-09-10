
# Changelog

All notable changes to this project will be documented in this file.

## [0.2.3] - 2024-09-11

This release focused heavily on bug fixing and quality-of-life improvements, addressing several key issues in the forms and data handling logic.

### Added
- **Acquisition Cost & Purchase Date**: Added new optional fields for "Acquisition Cost" and "Date of Purchase" to the gauge details, including locale-aware currency formatting on the detail page.

### Fixed
- **Gauge Creation Failures**: Resolved a series of critical bugs that prevented new gauges from being created, including issues with date serialization, server-side validation, `FormData` handling, and database security rule violations for `undefined` values. Both "Internal" and "External" calibration types now work correctly.
- **Inventory Not Updating**: The main inventory table now automatically refreshes after a new gauge is created.
- **Incomplete "Responsible Person" List**: The "Responsible Person" dropdown in the gauge form now correctly shows all people, including those with the "Contact" role.
- **UI Layout & Polish**:
  - Minimized the image preview in the gauge edit form to prevent the dialog from becoming too tall.
  - Fixed a UI flicker in the inventory table headers when hovering to drag/reorder columns.
  - Corrected alignment issues in the "Send for Service" dialog.
- **Sorted People Dropdown**: The "Responsible Person" list in the gauge form is now sorted alphabetically by name.
- **Form Crash**: Fixed a runtime error in the gauge form caused by a missing import for `FREQUENCY_OPTIONS`.


## [0.2.1] - 2024-09-10

This version marks a stable checkpoint for the application, reverting to the reliable in-memory sample data after encountering instability during the initial Firebase migration. It serves as a solid foundation for future development.

### Fixed

- **Reverted to Sample Data**: Rolled back the database integration to use the original in-memory mock data (`src/lib/data.ts`) to restore full application stability and functionality. All data operations are now synchronous and predictable.
- **Build & Runtime Errors**: Corrected various build and runtime errors caused by the incomplete/incorrect database migration, including issues with module resolution, duplicate function declarations, and infinite loops in data-joining logic.
- **UI Component Errors**: Fixed bugs in the `GaugeTable` and `GaugeStatusChart` components that prevented them from loading or displaying data correctly.

### Changed

- **Version Bump**: Increased the application version from `0.2.0` to `0.2.1` to signify this stable, mock-data-based version.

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
