# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- **QR Code Label Generation**:
  - Created a new page to generate and print physical labels for gauges.
  - Each label includes the gauge's item number, next calibration date, and a QR code.
  - Scanning the QR code opens the corresponding gauge's detail page in the application.
  - Added a "Print Label" button to the gauge detail page.

- **AI-Powered PDF Certificate Analysis**:
  - Implemented a new Genkit AI flow to analyze uploaded PDF calibration certificates for external calibrations.
  - The AI automatically extracts "As Found" values, "As Left" values, Out of Tolerance (OOT) status, and relevant notes.
  - Added an "Analyze Certificate with AI" button to the external calibration record form, which pre-fills the form fields with the extracted data.

- **Automatic Page Refresh on Data Change**:
  - Implemented a context-based refresh system.
  - The gauge detail page now automatically reloads its data after actions like editing, blocking/unblocking, or adding a calibration record, ensuring the displayed information is always current.

- **"Calibration Type" Column in Inventory**:
  - Added a new "Calibration Type" column to the main inventory table.
  - This allows users to see at a glance whether a gauge is calibrated internally or externally.

- **Chart Value Labels**:
  - Added numerical labels on top of each bar in the "Calibration Status" chart on the Overview page, making the exact count for each status immediately visible.

### Changed

- **Comprehensive German Localization**:
  - Translated the entire user interface into German, including all menus, buttons, labels, and dialogs.
  - Standardized the German term for "Gauge" to "Prüfmittel" across the application for consistency.
  - Ensured all date and time formats are displayed correctly according to German locale standards (e.g., DD.MM.YYYY).
  - Translated dynamic strings, such as frequency descriptions (e.g., "Halbjährlich (180 Tage)").
