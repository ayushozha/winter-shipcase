# Shipcase

[Open the workbench](https://winterlabs.srv1165436.hstgr.cloud/shipcase/) · [Watch the walkthrough](https://winterlabs.srv1165436.hstgr.cloud/shipcase/watch.html)

A reviewer needs to catch the second project pointing to the first project's source, a missing film or a submission label with no supporting evidence. Shipcase checks a CSV against files on the reviewer's computer. It does not send entries to organizers.

## First review

1. Open the included example and select **Conflicts**. Cloud Atlas and Blue Hour share a repository.
2. Edit Blue Hour. Give it `https://code.example/studio/blue-hour` as its repository. Saving the row also resolves the other project's warning.
3. Select **Missing items** to inspect Northline's missing film. **Packed** entries have all six preparation items. **Receipt logged** means the roster also carries a submission status and a receipt reference.
4. **Export review** downloads the findings. **Save roster** downloads the recognized fields and any edits. Select local supporting files again on the next visit. The original inputs stay untouched.

The demo uses invented addresses under .example and invented file metadata. Use **Open files** to choose one CSV with supporting files or a folder. Selecting a folder alone reruns the checks on the current rows. If the folder contains multiple CSVs, select individual files instead.

## File contract

Use comma-separated UTF-8 text with a header. The parser supports quoted commas, multiline fields, a leading BOM and escaped double quotes. It limits the input to 4 million characters, 100 columns and 2,000 projects. Headers are case-insensitive. Space-separated headings and their underscore equivalents match.

| Columns | Purpose |
| --- | --- |
| project, event, slug | The project name is required. Supply a distinct file prefix to override the normalized name. |
| event_url or url | Link to the organizer page |
| standalone or repo | A project repository URL. The individual repository wins over a fallback collection link. |
| app or demo, film or video | Link to the live project and demonstration |
| notes_file, cover_file, receipt_file | Optional overrides for local base names |
| status, submission or receipt | Status and HTTP(S) evidence URL |
| confirmed_at, deadline | Roster metadata carried through a save |

Unknown columns disappear from a saved roster. Retain the original. Exported values that start with a spreadsheet formula marker acquire a leading apostrophe.

The default files are `slug.md` or `slug.txt` for text, `slug.png`, `.jpg`, `.jpeg` or `.webp` for art, `slug.mp4` or `.webm` for a film, and `slug-receipt.png`, `.jpg` or `.pdf` for proof. Local checks ignore empty files, fold case and flag duplicate base names across folders.

## What the checks mean

- The six materials are the event, repository, working demo address, film, text and cover. An address must parse as HTTP or HTTPS without embedded credentials. The app never requests it during a scan.
- A receipt requires an evidence link or file plus a status of Submitted, Passed, Accepted or Confirmed. A missing status keeps the row out of Receipt logged. Conflicts take priority over missing items, then pack and evidence checks.
- The repository key collapses common GitHub and Bitbucket subpaths and GitLab's nested project view. It cannot resolve redirects or infer multiple URL aliases. Event links with different query strings need manual review.
- This is a presence check. Open the organizer acknowledgment yourself before recording success. A file can be named correctly and still contain the wrong work. No archive extraction, media decoding, eligibility review, content reading or submission happens here.

## Architecture and validation

`audit.mjs` contains all parsing, file indexing, collision checks, state selection and CSV serialization. `app.mjs` uses browser File objects, native dialogs, text nodes and Blob downloads. The page reads only the selected roster contents and file names and sizes. It has no backend, tracking service or account. Review data lives in memory for the lifetime of the page. Do not include sensitive links in exported reports.

Run `node --test projects/shipcase/audit.test.mjs` from the repository root. Use `npm run build` and the repository browser flow for desktop and mobile interaction tests. The tests cover quoted input, bad records, aliasing, evidence status, collisions, export escaping and a 2,000-row batch.

In a private trial, seven of 31 projects lacked matching text files. Two drafts were recovered. Five summaries were reconstructed from public documentation and clearly labelled. A second pass found all six materials for each project and receipt references for 14. This small check measures completeness of a particular folder and roster. No private material is bundled.

## Credits

The project responds to Ayush Ojha's request to track independent repositories, films and proof for a large set of developer projects. OpenAI Codex designed and implemented the app, tests and supporting materials. The film uses Motion Studio, the actual interface and original Sound narration. The prototype was prepared for the Future of Work track of [Beyond Tomorrow Summit Chapter 2](https://unstop.com/hackathons/beyond-tomorrow-summit-chapter-2-datanovathon-1874525).
