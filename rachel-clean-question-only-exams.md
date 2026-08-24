---
name: clean-question-only-exams
description: Clean completed or handwritten school exam PDFs into clear, printable question-only papers. Use when Crystal asks to 清空考卷、只留题目、去掉学生答案/手写、空白考卷、题目版, or needs matching A4 student and direct-answer PPTX/PDF versions from marked exam scans.
---

# Clean Question-Only Exams

Create a clear, printable exam without damaging printed questions, formulae, diagrams or tables. Treat student writing as disposable; treat original printed content as immutable.

## Source selection

1. Find all scans of the same paper locally before editing. Prefer the clearest scan for each page; use another student's scan only to recover a damaged printed area.
2. For a requested year-end paper, verify the cover says `年尾考` / `Final Exam`; do not substitute a mid-year paper.
3. Locate an official skema/answer source before making the answer version.
4. Keep source PDFs unchanged. Work in a new output folder/version.

## Page triage

Build the paper from pages that contain a question stem, numbered subpart, printed formula, table, data, graph, diagram, mark allocation, or printed instruction needed to answer it.

Skip pure student-response pages, blank answer spaces, graph-paper-only pages, and pages containing only student/teacher work unless the user explicitly asks to retain them. Do not insert blank replacement pages merely to preserve the original scan count.

## Cleanup method

1. Render each selected source page at print quality.
2. Clean one page at a time with image generation/editing. Instruct it to erase only handwriting, calculations, red teacher marks and annotations while preserving every printed word, formula, mark, header, footer, table and diagram exactly.
3. Inspect every generated page visually before accepting it. Reject it if any printed text is blurred, altered, missing, covered, or made unreadable.
4. When a handwritten mark overlaps printed content, first try another scan of that same page. If no clean alternate exists, use targeted restoration only; do not blanket-mask the page with white shapes.
5. Remove personal name/class/ID entries on the cover with a clean blank field while retaining the cover's printed layout.

Never use broad white overlays on question pages. Never retype an entire paper unless the user specifically requests retyping. Never invent replacement diagrams; preserve the original diagram or obtain a clean alternate scan.

## Build pattern

1. Make an A4 portrait student deck from the approved cleaned pages at full readable size.
2. If requested, make an answer deck with the identical question-page order and count. Put the relevant answer directly on that page.
3. Place answer panels only in genuine unused response space. If a page has no safe space, scale that answer-page question image down modestly and place the answer below it; never cover a question, table or diagram.
4. Produce both PPTX and PDF unless the user asks for one format/version only.
5. Preserve title/cover instructions exactly where requested. Add editable `PG` page numbering only when requested, and refresh it after any reordering.

## QA before delivery

1. Open/import every final PPTX and confirm matching student/answer slide counts.
2. Export PDFs and confirm their page counts and A4 page size.
3. Render and inspect the cover, first and last question pages, all cleaned diagrams/tables/graphs, and answer pages where the question image was resized.
4. Confirm the student version has no answer-only pages or handwritten student work, and the answer version does not cover any printed question content.
5. Deliver only the new output files; do not delete originals or prior versions unless the user explicitly authorizes cleanup.
