# Debug Notes

## 1. `pdf-parse` v2.x API Incompatibility (`TypeError: pdfParse is not a function`)
- **Problem**: Initial PDF extraction in `server/src/services/documentService.js` called `pdfParse(dataBuffer)`, which threw a `TypeError` at runtime.
- **Root Cause**: The installed version `pdf-parse@2.4.5` uses a class-based API (`new PDFParse({ data: dataBuffer })`) rather than the v1.x default function export.
- **Investigation**: Inspected `require('pdf-parse')` exports in Node.js `v22.18.0` and confirmed it exports `{ PDFParse, ... }`.
- **Solution**: Updated `documentService.js` to instantiate `new PDFParse({ data: dataBuffer })`, call `await parser.getText()`, and clean up with `await parser.destroy()` in a `finally` block. Also added a `%PDF-` magic-byte signature check.
- **Verification**: Uploaded a valid multi-object PDF via `POST /api/documents`, confirmed `201` response, verified `extractedText` in MongoDB, and confirmed `GET /api/documents/:id` returned the expected text.

## 2. Unused `SectionPlaceholder` Causing Production Build Failure (`TS6133`)
- **Problem**: Running `npm run build` (`tsc -b && vite build`) in `client/` failed with `src/App.tsx(11,10): error TS6133: 'SectionPlaceholder' is declared but its value is never read.`
- **Root Cause**: After replacing the last placeholder tab (`HistoryPage`) in `App.tsx`, `SectionPlaceholder` remained declared in the file, which `tsc -b` rejects under strict TypeScript settings.
- **Investigation**: Checked the `tsc -b` compiler output pointing to `src/App.tsx` line 11.
- **Solution**: Removed the unused `SectionPlaceholder` function from `client/src/App.tsx`.
- **Verification**: Re-ran `npx tsc --noEmit` and `npm run build`; both exited with code `0`.

## 3. PowerShell `$in` Variable Interpolation in Inline Verification Script
- **Problem**: Running an inline Node.js cleanup script inside a double-quoted PowerShell command failed with `InvalidVariableReferenceWithDrive` at `{ $in: [u1Email, u2Email] }`.
- **Root Cause**: PowerShell treats `$in:` inside double-quoted strings as a PowerShell variable/drive reference before passing the string to `node -e`.
- **Investigation**: Inspected the PowerShell parser error pointing to `$in:` in the `deleteMany` call.
- **Solution**: Escaped `$in` as `` `$in `` in PowerShell double-quoted inline scripts.
- **Verification**: Re-ran the integration test script; all assertions and MongoDB cleanup completed with exit code `0`.
