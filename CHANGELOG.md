# Changelog

All notable changes to this project will be documented in this file.

## [0.2.0] - 2024-07-30

This version introduces several major features focused on improving workflow efficiency, bridging the gap between physical and digital records, and enhancing the user interface.

### Added

- **AI-Powered PDF Certificate Analysis**:
  - Implemented a new Genkit AI flow (`analyze-calibration-certificate.ts`) to analyze uploaded PDF calibration certificates for external calibrations.
  - The AI automatically extracts "As Found" values, "As Left" values, Out of Tolerance (OOT) status, and relevant notes from the certificate.
  - Added an "Analyze Certificate with AI" button to the external calibration record form, which pre-fills the form fields with the extracted data, saving time and reducing manual entry.

- **QR Code Label Generation**:
  - Created a new page (`/dashboard/gauges/[id]/label`) to generate and print physical labels for gauges.
  - Each label includes the gauge's item number, next calibration date, and a QR code that links directly to the gauge's detail page in the application.
  - Added a "Print Label" button to the gauge detail page for easy access.

- **Automatic Page Refresh on Data Change**:
  - Implemented a context-based refresh system (`RefreshProvider`) to ensure data is always current.
  - The gauge detail page now automatically reloads its data after actions like editing, blocking/unblocking, or adding/deleting a calibration record.

- **"Calibration Type" Column in Inventory**:
  - Added a new "Calibration Type" column to the main inventory table (`GaugeTable`), allowing users to see at a glance whether a gauge is calibrated internally or externally.

- **Chart Value Labels**:
  - Added numerical labels on top of each bar in the "Calibration Status" chart on the Overview page, making the exact count for each status immediately visible.

- **Application Version Display**:
  - The application's version number (from `package.json`) is now displayed in the sidebar footer for easy reference.

### Changed

- **Version Bump**:
  - Increased the application version from `0.1.0` to `0.2.0` to reflect the substantial addition of new features.

- **Comprehensive German Localization**:
  - Translated the entire user interface into German, including all new features, menus, buttons, labels, and dialogs.
  - Standardized the German term for "Gauge" to "Prüfmittel" across the application for consistency.
  - Ensured all date and time formats are displayed correctly according to German locale standards (e.g., DD.MM.YYYY).
  - Translated dynamic strings, such as frequency descriptions (e.g., "Halbjährlich (180 Tage)").
