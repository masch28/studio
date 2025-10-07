# Changelog

All notable changes to this project will be documented in this file.

## [0.3.8] - 2024-09-15

This release focuses on enhancing the supplier management module by adding a comprehensive audit trail and improving the transparency and flexibility of the scoring system.

### Added
- **Supplier History Tracking**: Implemented a complete change log for each supplier. A new "History" button on the supplier detail page opens a dialog showing all modifications to master data, certificates, and evaluations, including who made the change and when.
- **Manual Certificate Score Override**: Added a new optional "Manueller Zertifikate-Score" field to the supplier evaluation form. This allows users to manually set the certificate score to handle special cases where a poor score is not the supplier's fault.

### Changed
- **Certificate Score Visibility**: The supplier detail page now clearly displays a breakdown of the latest evaluation, showing how the "Bewertungspunkte (Kriterien)" and "Zertifikate-Score" combine to form the final weighted "Gesamtpunktzahl". The printable scorecard has also been updated to include the certificate score for each historical evaluation.
- **Certificate Reminder Tracking**: The system now tracks when a reminder email for an expiring or expired certificate has been sent. The "Send Reminder" button is disabled after use and a "Reset" button is available to allow a new reminder to be sent.

### Fixed
- **Incorrect Evaluation Weighting**: Corrected the weighting calculation in the supplier evaluation form. The criteria weights now correctly sum to 90%, with the certificate compliance score making up the remaining 10%, ensuring the total score does not exceed 100%.
- **Historical Score Calculation**: The certificate score for past evaluations is now saved as a "snapshot" at the time of evaluation, preventing it from being recalculated with real-time data and ensuring historical accuracy.
- **Certificate Reminder Reset**: Fixed a bug where the "Reset Reminder" button for supplier certificates was not functioning correctly.
- **Build Error**: Resolved a build error in `add-calibration-record-form.tsx` by removing an import for a non-existent `analyzeCertificateAction`.

## [0.3.7] - 2024-09-14

This release focuses on improving the user interface and overall application stability.

### Added
- **Company Information Layout:** Updated the layout of the company information settings page for better organization and clarity, separating account and general information.
- **Test Plan Printing:** Added the ability to print a detailed report for individual test plans directly from both the detail page and the main list view.
- **Improved Form Layout:** The test plan creation/edit dialog now has proper padding and is fully scrollable to prevent UI cut-offs on smaller screens.

### Changed
- **Sidebar User Display:** The user information block in the sidebar has been redesigned. The user's name and email address are now displayed next to the avatar, with the settings icon on the far right for a cleaner look. The email address font size has been reduced for better visual hierarchy.
- **Standardized Email Layout:** The layout for reminder emails has been adjusted to include proper spacing and formatting for better readability in email clients.

### Fixed
- **Dependency Conflicts:** Resolved persistent `ERESOLVE` errors during `npm install` by removing the `genkit`-related packages that were causing dependency conflicts, temporarily disabling the "Quality Feed" feature to ensure application stability.
- **Critical Authentication Bug:** Fixed a "User not authenticated" error that was blocking users from returning a gauge from service. The action is now correctly attributed to the logged-in user.
- **License Screen Flicker:** Eliminated a visual "flicker" where the "License Required" screen would briefly appear on page load, even with a valid license. The application now shows a loading indicator while validating the license.
- **Disappearing "Tier" Label:** Removed the redundant "Tier: Pro" label from the license settings screen for a cleaner look.
- **File Upload Failures:** Resolved a `TypeError: Failed to fetch` error that occurred when uploading PDF files by refactoring the upload logic to use a standard Next.js API route instead of a server action.
- **Incorrect Service History User:** Corrected the service history log to show the actual user who performed an action, instead of the generic "System" or "Anonymous" labels.
- **Disabled Action Button:** The "Add Record" button on the gauge detail page is now correctly disabled when a gauge is out for service, preventing data inconsistencies.

## [0.3.5] - 2024-09-13

This release introduces significant UI enhancements, focusing on a more dynamic and responsive user experience, while also fixing critical rendering and print layout bugs.

### Added
- **Dynamic Inventory Table**: The main inventory table now supports drag-and-drop column reordering. The user's custom column layout is automatically saved to the browser's local storage and restored on subsequent visits.
- **QR Code on Detail Page**: A QR code that links directly to the gauge's detail page is now prominently displayed on the page, simplifying access from mobile devices and bridging the gap with the printable label.

### Changed
- **Improved UI Responsiveness**: All data tables (Inventory, People, Contracts, etc.) are now fully responsive. On smaller screens, they will horizontally scroll within their card container, preventing page layout distortion.
- **Optimized Gauge Detail View**: The layout of the gauge detail page has been made more compact, moving the image and QR code to a narrower sidebar. This makes key information visible with less scrolling, especially on laptop screens.
- **Consistent Button Styling**: The "Print Label" button on the gauge detail page now uses the standard "outline" style to match the application's design language.
- **Improved Loading Feedback**: The loading indicator is now more reliably displayed when navigating between main sections of the application, providing clearer feedback to the user.

### Fixed
- **Print Layout**:
    - Resolved an issue where the sidebar and its trigger icon were incorrectly included in the print view. All navigation elements are now correctly hidden when printing.
- **Critical Hydration Errors**:
    - Fixed a series of React hydration errors originating from the `Sidebar` component (`useIsMobile` hook) that caused a mismatch between server-rendered and client-rendered HTML. The component now renders a placeholder until the client has mounted, ensuring consistency.
- **German Translations**: Corrected several minor translation issues, including inconsistent button labels and superfluous text on detail pages.

## [0.3.4] - 2024-09-13

This release focused on improving user experience and data consistency, adding more flexible configuration options, and enhancing the visual polish of the application.

### Added
- **Persistent Column Order**: The column order in the main inventory table is now saved in the browser's local storage, so custom layouts are remembered between sessions.
- **Default Gauge Image**: Added a new section in "Settings" -> "Company" to upload a default image that will be used for any gauge that does not have its own specific image.

### Changed
- **Visual Polish**: Updated all cards and tables with a more pronounced drop shadow (`shadow-md`) to create a subtle 3D effect and improve visual depth.
- **Improved Data Entry**:
    - The "Item Number" field in the gauge form now comes pre-filled with "PM-" to ensure consistent formatting.
    - The "Serial Number" field is no longer a mandatory requirement when creating or editing a gauge.
- **Clearer Calibration Status**: Both internal and external calibration records now explicitly show a green checkmark icon for "OK" status (`isOOT: false`) for immediate visual confirmation.

### Fixed
- **UI Layout**: Corrected a layout issue in all table views where the search input field text could be cut off. The search field is now fully responsive.
- **Default Image Upload**: Fixed a bug where the newly uploaded default gauge image was not being saved correctly.
- **Form UI Glitch**: Resolved a minor visual issue in the "Gauge Types" settings dialog where the input field was too close to the dialog edges.
- **Runtime Error**: Fixed a crash in the Settings page caused by a missing `FormDescription` component import.

## [0.3.3] - 2024-09-12

This release focused on unifying the application's look and feel by migrating all main table views to a consistent card-based layout. It also introduces the foundation for "Special Audits" and resolves several visual glitches and layout inconsistencies.

### Added
- **Special Audits**: Introduced a new "Special Audits" section with a dedicated page (`/dashboard/audits`) to plan and track non-standard quality checks. Includes functionality to create new audits.
- **Consistent Card Layout**: All primary data tables (Inventory, Contracts, Service Providers, People) are now wrapped in a `Card` component, creating a unified and polished user interface across the application.
- **Report Titles**: Added clear, descriptive titles to all print-view pages (e.g., "Prüfmittel-Stammblatt") for better document identification.

### Changed
- **Workflow Visualization**: Improved the layout of the workflow visualization pages (web and print) by adjusting spacing and alignment to ensure multi-step processes are displayed cleanly on a single line.

### Fixed
- **Table Hover-Effect**: Corrected an issue where action buttons (Edit/Delete) in tables would improperly trigger the row's hover state. The button hover effect is now isolated and consistent.
- **Report Print Page Crash**: Fixed a critical runtime error (`Failed to load chunk`) on the inventory report print page caused by an incorrect implementation of React Suspense.
- **Form Layout**: Resolved an issue in the "Test Plan" dialog where input fields were overflowing their container.
- **Localization**: Corrected several missing German translations on the gauge detail page and for email reminder buttons.

## [0.3.2] - 2024-09-12

This release focused on significant usability improvements and bug fixes across the application, particularly in dialogs and user workflows.

### Known Issues
- **Dialog Stability**: Some dialogs, particularly the date picker, still exhibit a "jumping" behavior when navigating between months, which can affect layout alignment. This will be addressed in a future update.
- **Inventory Table Column Order**: The "Actions" column in the main inventory table is not reliably fixed as the last column, and the "Responsible" column is not correctly hidden by default. This will be addressed in a future update.

### Added
- **"OK" Button for Date Pickers**: Added an "OK" button to all date selection dialogs, requiring explicit confirmation and preventing accidental changes.
- **Improved Service Workflow**: The "Return from Service" dialog now offers a clear choice between returning a gauge with a new calibration record or simply canceling the service status to correct mistakes, resolving a workflow dead-end.
- **Action Icons in Tables**: Added explicit "Edit" (pencil) and "Delete" (trash) icons to the actions column in the People, Service Providers, and Contracts tables for clearer, more ergonomic user interaction.

### Changed
- **Gauge Label Polish**: The printable gauge label is now wider and includes the gauge's name for better identification. The "GaugeWise" icon has been removed for a cleaner look, and the "CW" (calendar week) prefix is now correctly translated to "KW" in the German UI.
- **Action Button Hover-Effect**: Unified and enhanced the hover-effect for "Edit" and "Delete" buttons in tables, making the interaction clearer and more consistent. The buttons now scale slightly on hover to provide better visual feedback.

### Fixed
- **Persistent Company Logo**: Fixed a critical bug where the uploaded company logo was not being saved, making it unavailable for delivery notes. The logo is now correctly persisted.
- **Dialog Stability**:
    - Eliminated the "jumping" behavior in the date picker dialog when navigating between months by enforcing a fixed height.
    - Fixed the same "jumping" issue in the "Edit Gauge" form when switching between tabs.
- **Next.js Server Module Error**: Resolved a startup error (`'import', and 'export' cannot be used outside of module code`) in `src/lib/data.ts` caused by an incorrect file structure.
- **Event Bubbling in Tables**: Stopped hover events on action icons (like the delete button) from bubbling up to the table row, preventing the entire row from highlighting when interacting with a specific action icon.

## [0.3.1] - 2024-09-12

This release stabilizes the application by reverting the data source from a live Firebase Firestore database back to the local mock data (`seed-data`). This resolves critical "RESOURCE_EXHAUSTED" errors caused by exceeding the Firestore free tier quota and ensures the application remains fully functional for further development.

### Changed
- **Data Layer**: Reverted `src/lib/data.ts` to read from and write to local JSON files instead of making live calls to Firebase Firestore. This eliminates all database read/write operations that were causing quota-related crashes.

## [0.3.0] - 2024-09-12

This release marks a significant architectural change, migrating the application's data layer from a temporary, in-memory mock data system to a persistent, live Firebase Firestore database.

### Added
- **Firebase Firestore Integration**: Replaced the entire mock data layer (`seed-data` JSON files) with a fully asynchronous data service (`src/lib/data.ts`) that interacts directly with the Firestore database using the client-side SDK.
- **Firestore Security Rules**: Implemented initial security rules in `firestore.rules` to protect the database while allowing authenticated user access.

### Changed
- **Data Layer**: All data operations (CRUD) are now asynchronous and interact with a live database, providing data persistence.
- **Dependencies**: Added `uuid` for client-side ID generation.

## [0.2.4] - 2024-09-12

This release marks a critical stabilization of the application after a series of build and runtime errors. It reverts the application to a reliable state using in-memory mock data, ensuring all features are functional and the development environment is stable.

### Fixed
- **Reverted Failed Database Migration**: Rolled back an unstable Firebase Firestore integration to the original mock data implementation (`src/lib/data.ts`) to restore full application stability.
- **Corrected Build & Runtime Errors**: Fixed numerous critical errors that arose after the rollback, including:
    - Resolved `'use server'` directive violations by making all exported server-side functions asynchronous.
    - Corrected invalid import paths for mock data JSON files.
    - Eliminated an infinite recursion loop in the data enrichment logic that caused crashes on detail pages.
    - Updated UI components to correctly handle asynchronous data fetching with `useEffect` and `await`.

## [0.2.3] - 2024-09-12

This release focused on quality-of-life improvements and visual polish, particularly for the print and UI components.

### Added
- **Visual Polish for Print**: Refined the print layout for delivery notes, removing background colors and standardizing borders for a more professional appearance.
- **Enhanced Chart Legend**: Added colored dots to the legend of the "Calibration Status" donut chart on the Overview page for better readability.

### Changed
- **UI Enhancements**:
  - Increased the size of the company logo on delivery notes for better visibility.
  - Converted the "Calibration Status" bar chart to a more compact and visually appealing donut chart.

### Fixed
- **Missing Company Logo**: Corrected an issue where the company logo was not appearing in the settings page due to a regression in the `ImageDropzone` component.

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
