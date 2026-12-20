import path from "path";
import logger from "../utils/logger.js";
import { generateContent } from "../services/geminiService.js";
import {
  listPrompts,
  contentStructurePrompts,
} from "../prompts/titlesPrompts.js";
import {
  listContentPrompts,
  lessonContentPrompts,
} from "../prompts/contentPrompts.js";
import {
  saveJson,
  saveText,
  ensureDir,
  fileExists,
  readJson,
  readFile,
} from "../utils/fileUtils.js";
import {
  generateHTMLDocument,
  convertHTMLToPDF,
} from "../services/pdfService.js";

const OUTPUT_DIR = path.join(process.cwd(), "output");

export async function generateTitles(
  language,
  outputLanguage = "arabic",
  type = "titles",
) {
  logger.info(
    `🧠 Generating structured ${type} for ${language} in ${outputLanguage}...`,
  );

  let prompt;
  if (type === "list") {
    prompt = listPrompts(language, outputLanguage);
  } else {
    prompt = contentStructurePrompts(language, outputLanguage);
  }

  try {
    const structured = await generateContent(prompt);

    await ensureDir(OUTPUT_DIR);

    const baseName =
      type === "titles" ? "classified_titles.json" : `classified_${type}.json`;
    const outPath = path.join(OUTPUT_DIR, baseName);

    await saveJson(outPath, structured);

    if (type === "titles" && structured?.topics) {
      const titles = structured.topics.map((t) => t?.title).filter(Boolean);
      if (titles.length > 0) {
        const titlesPath = path.join(
          OUTPUT_DIR,
          `${language.toLowerCase()}_titles.txt`,
        );
        await saveText(titlesPath, titles.join("\n"));
      }
    }

    logger.success(`Structured ${type} for ${language} saved to ${outPath}`);
    return structured;
  } catch (error) {
    logger.error("Error generating structured titles:", error);
    throw error;
  }
}

async function generateBatch(
  formattedBatch,
  language,
  outputLanguage,
  type,
  batchSize,
) {
  const batchDetails = formattedBatch
    .map(
      (item, idx) =>
        `Lesson ${idx + 1}: "${item.lesson}" (Topic: "${item.topic}")`,
    )
    .join("\n");

  let prompt;
  if (type === "list") {
    prompt = listContentPrompts(
      batchDetails,
      language,
      outputLanguage,
      batchSize,
    );
  } else {
    prompt = lessonContentPrompts(
      batchDetails,
      language,
      outputLanguage,
      batchSize,
    );
  }

  const response = await generateContent(prompt);

  if (!Array.isArray(response) || response.length !== batchSize) {
    throw new Error(
      `Invalid batch output: Expected array of matching length ${batchSize}, got ${response?.length}`,
    );
  }

  return response.map((item, idx) => ({
    title: `${formattedBatch[idx].topic} — ${formattedBatch[idx].lesson}`,
    topic: formattedBatch[idx].topic,
    lesson: formattedBatch[idx].lesson,
    content: item.content || item.description, // Handle both content and list types
  }));
}

export async function generateAllContent(
  language,
  outputLanguage = "arabic",
  type = "content",
  mainColor = "#AF4796",
) {
  const titlesPath = path.join(OUTPUT_DIR, "classified_titles.json");

  if (!(await fileExists(titlesPath))) {
    throw new Error(`Missing ${titlesPath}. Generate titles first.`);
  }

  const data = await readJson(titlesPath);
  const topics = data.topics || [];

  // Flatten lessons
  const allTasks = [];
  for (const topic of topics) {
    if (topic.lessons) {
      for (const lesson of topic.lessons) {
        allTasks.push({ topic: topic.title, lesson });
      }
    } else if (topic.items) {
      // Handle list type where we might want to generate content for items
      for (const item of topic.items) {
        allTasks.push({ topic: topic.title, lesson: item });
      }
    }
  }

  // Load existing
  const contentJsonPath = path.join(OUTPUT_DIR, "content.json");
  let existingResults = [];
  if (await fileExists(contentJsonPath)) {
    try {
      existingResults = await readJson(contentJsonPath);
      if (!Array.isArray(existingResults)) existingResults = [];
    } catch (e) {
      existingResults = [];
    }
  }

  const completedTitles = new Set(
    existingResults.filter((r) => r.title && r.content).map((r) => r.title),
  );

  const remainingTasks = allTasks.filter(
    (t) => !completedTitles.has(`${t.topic} — ${t.lesson}`),
  );

  const total = allTasks.length;
  const remaining = remainingTasks.length;
  const batchSize = 1;

  logger.info(
    `🚀 Starting generation: ${total} total, ${total - remaining} done, ${remaining} to go.`,
  );

  const allResults = [...existingResults];

  for (let i = 0; i < remaining; i += batchSize) {
    const batch = remainingTasks.slice(i, i + batchSize);

    try {
      logger.log(`📘 Generating batch ${Math.ceil((i + 1) / batchSize)}...`);
      const batchResults = await generateBatch(
        batch,
        language,
        outputLanguage,
        type,
        batch.length,
      );
      allResults.push(...batchResults);

      // Save intermediate
      await saveJson(contentJsonPath, allResults);
      logger.success(`Saved batch progress.`);

      // Rate limit
      if (i + batchSize < remaining) {
        await new Promise((r) => setTimeout(r, 4000));
      }
    } catch (error) {
      logger.error(
        `Failed to generate batch starting at index ${i}:`,
        error.message,
      );
      // Don't stop entirely, just log (or you could throw to stop)
    }
  }

  if (type === "content") {
    // Generate HTML and PDF automatically for content
    const htmlContent = await generateHTMLDocument(
      language,
      allResults,
      mainColor,
    );
    const htmlPath = path.join(OUTPUT_DIR, "content.html");
    await saveText(htmlPath, htmlContent);

    const pdfName = `${language.replace(/\s+/g, "_")}_summary.pdf`;
    try {
      const pdfPath = await convertHTMLToPDF(htmlContent, pdfName);
      logger.success(`PDF generated at: ${pdfPath}`);
    } catch (err) {
      logger.error(`Failed to generate PDF: ${err.message}`);
    }
  }

  return allResults;
}

export async function createPdfFromHtml(
  language,
  htmlPath,
  mainColor = "#AF4796",
) {
  if (!(await fileExists(htmlPath))) {
    throw new Error(`HTML file not found: ${htmlPath}`);
  }
  // Note: When creating from existing HTML, we might be double-wrapping if the HTML is already full.
  // However, usually we interpret the HTML file as just the content if we are re-generating.
  // But `generateHTMLDocument` creates a full HTML with styling.
  // If the user passes an already styled HTML, we might just want to convert it directly.
  // BUT the request is to "add ability to select main color", which implies we are generating the styling potentially.
  // Let's assume for `createPdfFromHtml` specifically, if we are reading a raw `content.txt` or JSON it would be better,
  // but here we are reading `content.html` which likely ALREADY has the old color hardcoded if it was generated before.
  // To properly support changing color of EXISTING content, we should ideally regenerate the HTML wrapping.
  // However, `createPdfFromHtml` in the previous code read the file and sent it to `convertHTMLToPDF`.
  // If `htmlPath` is the fully generated HTML, we can't easily change the CSS variables unless we inject a style tag.

  // STRATEGY: We will try to read `content.json` instead if available to regenerate fresh HTML with new color,
  // OR we will inject a script/style into the existing HTML to override variables.
  // Let's try to simple inject the CSS variables into the head if it's a full HTML doc.

  let htmlContent = await readFile(htmlPath);

  // Inject CSS variables for color override if it matches our template
  if (htmlContent.includes("</body>")) {
    const styleOverride = `
        <style>
        :root {
            --primary-color: ${mainColor} !important;
            --primary-dark: color-mix(in srgb, ${mainColor}, black 20%) !important;
            --primary-light: color-mix(in srgb, ${mainColor}, white 20%) !important;
            --primary-bg: color-mix(in srgb, ${mainColor}, white 90%) !important;
        }
        /* Override hardcoded classes if they don't use variables yet (legacy support) */
      :root {
            --primary-color: #3D7AAB;
            --primary-dark: color-mix(in srgb, #3D7AAB, #101827 28%);
            --primary-bg: color-mix(in srgb, #3D7AAB, white 91%);
            --text-color: #1d2939;
            --muted-color: #667085;
            --border-color: #dfe5ec;
            --surface-color: #f6f8fb;
            --code-bg: #17212f;
            --code-text: #e6edf5;
        }
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
       body {
  font-family: "Cairo", sans-serif;
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-color);
  background: #FFFFFF;
}



.cover-page {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;

  min-height: 100%;
  padding: 80px 64px;
  overflow: hidden;
  text-align: left;

  background:
    linear-gradient(135deg, #ffffff 55%, #fff5f1 100%);

  border-top: 8px solid var(--primary-color);
}

/* Large decorative background */
.cover-page::before {
  content: "DOM";
  position: absolute;
  z-index: -1;

  right: -35px;
  top: 50%;
  transform: translateY(-55%);

  color: var(--primary-color);
  opacity: 0.055;

  font-size: 210px;
  font-weight: 900;
  letter-spacing: -15px;
  line-height: 1;
}

/* Accent decoration */
.cover-page::after {
  content: "";
  position: absolute;
  z-index: -1;

  width: 180px;
  height: 180px;
  right: 65px;
  top: 70px;

  border: 2px solid var(--primary-color);
  border-radius: 50%;
  opacity: 0.12;
}

/* Content */
.cover-page > * {
  position: relative;
  z-index: 1;
}

/* Language */
.cover-language {
  margin-bottom: 45px;

  color: var(--primary-dark);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 5px;
  text-transform: uppercase;
}

/* Badge */
.cover-badge {
  display: inline-block;
  padding: 9px 18px;
  margin-bottom: 25px;

  color: var(--primary-dark);
  background: var(--primary-bg);
  border-left: 4px solid var(--primary-color);

  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1px;
}

/* Title */
.cover-title {
  max-width: 650px;
  margin: 0 0 25px;

  color: #17212f;
  font-size: 68px;
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: -3px;

  text-align: left;
}

.cover-title span {
  display: block;
  margin-top: 12px;
  color: var(--primary-color);
}

/* Subtitle */
.cover-subtitle {
  max-width: 480px;
  margin: 0;

  color: var(--muted-color);
  font-size: 18px;
  line-height: 1.9;

  text-align: left;
}

/* Image */
.cover-image {
  display: block;
  width: 100%;
  max-width: 390px;
  max-height: 260px;

  object-fit: contain;
  margin: 35px 0;
}

/* Footer */
.cover-footer {
  width: 100%;
  margin-top: auto;
  padding-top: 30px;

  color: var(--muted-color);
  border-top: 1px solid #e9e9e9;

  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  text-align: left;
}

@media (max-width: 600px) {
  .cover-page {
    padding: 55px 28px;
  }

  .cover-page::before {
    font-size: 130px;
    right: -20px;
  }

  .cover-title {
    font-size: 46px;
    letter-spacing: -2px;
  }

  .cover-subtitle {
    font-size: 16px;
  }
}



.toc-title {
  margin-bottom: 24px;
  padding-bottom: 12px;
  color: #17212F;
  font-size: 26px;
  font-weight: 800;
  border-bottom: 2px solid var(--border-color);
}

.toc-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
  padding: 12px 14px;
  background: var(--surface-color);
  border: 1px solid var(--border-color);
  border-right: 3px solid var(--primary-color);
  border-radius: 6px;
  break-inside: avoid;
}

.toc-item-title {
  flex: 1;
  color: var(--text-color);
  font-weight: 600;
}

.toc-item-number {
  color: var(--primary-color);
  font-weight: 800;
}


.content-section {
  color: var(--text-color);
  line-height: 1.9;
}

.section-title {
  margin-bottom: 24px;
  padding: 14px 18px;
  color: #17212F;
  background: var(--primary-bg);
  border-right: 5px solid var(--primary-color);
  border-radius: 4px;
  font-size: 21px;
  font-weight: 800;
  line-height: 1.6;
}

.content-section h2 {
  margin-top: 28px;
  margin-bottom: 14px;
  padding-bottom: 8px;
  color: #17212F;
  font-size: 19px;
  font-weight: 800;
  border-bottom: 1px solid var(--border-color);
  break-after: avoid;
}

.content-section h3 {
  margin-top: 22px;
  margin-bottom: 10px;
  padding-right: 10px;
  color: var(--primary-dark);
  border-right: 3px solid var(--primary-color);
  font-size: 16px;
  font-weight: 700;
  break-after: avoid;
}

.content-section p {
  margin: 10px 0 16px;
}

.content-section ul,
.content-section ol {
  padding-right: 26px;
  margin: 10px 0 20px;
}

.content-section li {
  margin-bottom: 7px;
  padding-right: 3px;
}

.content-section li::marker {
  color: var(--primary-color);
}

.content-section strong {
  color: #17212F;
  font-weight: 700;
}


pre {
  margin: 16px 0 22px;
  padding: 16px 18px;
  color: var(--code-text);
  background: var(--code-bg);
  border-left: 4px solid var(--primary-color);
  border-radius: 6px;
  font-family: "Cascadia Code", "Consolas", monospace;
  font-size: 12px;
  line-height: 1.8;
  direction: ltr;
  text-align: left;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 2;
  break-inside: avoid;
}

pre code {
  padding: 0;
  color: inherit;
  background: transparent;
  border: none;
  font: inherit;
  direction: ltr;
  unicode-bidi: isolate;
}


code {
  padding: 2px 6px;
  color: var(--primary-dark);
  background: var(--primary-bg);
  border: 1px solid #FFE1D9;
  border-radius: 4px;
  font-family: "Cascadia Code", "Consolas", monospace;
  font-size: 0.9em;
  direction: ltr;
  unicode-bidi: isolate;
}


.note,
.info-box {
  margin: 18px 0;
  padding: 14px 16px;
  background: var(--surface-color);
  border: 1px solid var(--border-color);
  border-right: 4px solid var(--primary-color);
  border-radius: 5px;
  break-inside: avoid;
}

.warning,
.warning-box {
  margin: 18px 0;
  padding: 14px 16px;
  color: #7C2D12;
  background: #FFF7ED;
  border: 1px solid #FED7AA;
  border-right: 4px solid #EA580C;
  border-radius: 5px;
  break-inside: avoid;
}


table {
  width: 100%;
  margin: 18px 0 24px;
  border-collapse: collapse;
  font-size: 12px;
}

thead {
  color: #FFFFFF;
  background: #273444;
}

th,
td {
  padding: 10px 12px;
  border: 1px solid var(--border-color);
  text-align: right;
  vertical-align: top;
}

tbody tr:nth-child(even) {
  background: var(--surface-color);
}

th {
  font-weight: 700;
}


a {
  color: var(--primary-dark);
  text-decoration: none;
}


.content-section img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 18px auto;
  border-radius: 6px;
}


blockquote {
  margin: 18px 0;
  padding: 12px 16px;
  color: var(--muted-color);
  background: var(--surface-color);
  border-right: 3px solid var(--border-color);
}

h1,
h2,
h3,
h4 {
  break-after: avoid;
}

img,
table {
  break-inside: avoid;
}


@media print {
  body {
    background: #FFFFFF;
  }

  .cover-page {
    background: #FFFFFF;
  }

  .content-section,
  .toc-item,
  pre,
  table,
  .note,
  .info-box,
  .warning,
  .warning-box {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}

@page {
  size: A4;
}

body {
  background: #eef2f6;
  color: var(--text-color);
  font-size: 14px;
  line-height: 1.95;
}

.cover-page,
.toc-page,
.content-section {
  width: 100%;
  min-height: 257mm;
  background: #ffffff;
  break-after: page;
}
.cover-page {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: flex-start;      /* start = right side in RTL */
  justify-content: center;
  width: 100%;
  min-height: 257mm;
  padding: 32mm 22mm 28mm;
  background: #ffffff;
  border-top: 7px solid var(--primary-color);
  direction: rtl;
  font-family: "Cairo", sans-serif;
  break-after: page;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

/* decorative shapes */
.cover-page::before,
.cover-page::after {
  content: "";
  position: absolute;
  border-radius: 50%;
  z-index: 0;
}
.cover-page::before {
  width: 310px; height: 310px;
  top: -180px; right: -120px;
  background: var(--primary-bg);
}
.cover-page::after {
  width: 230px; height: 230px;
  bottom: -145px; left: -100px;
  border: 25px solid var(--primary-bg);
}

.cover-page > * { position: relative; z-index: 1; }

.cover-logo {
  width: 140px;
  height: auto;
  margin-bottom: 36px;
}

.cover-language {
  display: inline-block;
  margin: 0 0 28px;
  padding: 6px 28px 8px;
  color: var(--primary-color);
  border-top: 2px solid var(--primary-color);
  border-bottom: 2px solid var(--primary-color);
  font-size: 26px;
  font-weight: 800;
  line-height: 1.6;
  letter-spacing: 3px;
  direction: ltr;
}

.cover-title {
  max-width: 520px;
  margin: 0 0 18px;
  color: var(--ink);
  font-size: 44px;
  font-weight: 800;
  line-height: 1.5;
  text-align: right;
}
.cover-title .accent {
  color: var(--primary-color);
  direction: ltr;
  unicode-bidi: isolate;
  display: inline-block;
}

.cover-subtitle {
  max-width: 440px;
  margin: 0;
  padding-right: 16px;
  border-right: 4px solid var(--primary-color);
  color: var(--muted);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.8;
      text-align: right;

}

.cover-footer {
  position: absolute !important;
  right: 22mm; left: 22mm; bottom: 18mm;
  display: flex;
  justify-content: space-between;
  padding-top: 14px;
  border-top: 1px solid #d9dee6;
  color: var(--muted);
  font-size: 16px;
  font-weight: 600;
}

.toc-page {
  padding: 16mm 10mm;
}

.toc-title {
  display: flex;
 
  gap: 14px;
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 2px solid var(--primary-color);
  font-size: 25px;
}

.toc-item {
  margin-bottom: 8px;
  padding: 9px 13px;
  background: #ffffff;
  border: 1px solid var(--border-color);
  border-right: 4px solid var(--primary-color);
  border-radius: 8px;
  color: var(--text-color);
  font-size: 13px;
  line-height: 1.7;
  box-shadow: 0 2px 6px rgba(16, 24, 40, 0.04);
}

.content-section {
  padding: 10mm 8mm 12mm;
  break-before: page;
  color: var(--text-color);
}

.content-section > div[dir="rtl"] {
  font-size: 14px !important;
  line-height: 2 !important;
}

.section-title {
  margin: 0 0 22px;
  padding: 12px 16px;
  background: var(--primary-bg);
  border-right: 6px solid var(--primary-color);
  border-radius: 0 10px 10px 0;
  color: #17212f;
  font-size: 22px;
  line-height: 1.6;
}

.content-section h2 {
  margin-top: 26px;
  margin-bottom: 15px;
  padding-bottom: 9px;
  color: #17212f;
  border-bottom: 1px solid var(--border-color);
  font-size: 21px;
}

.content-section h3 {
  margin-top: 22px;
  margin-bottom: 9px;
  padding-right: 11px;
  color: var(--primary-dark);
  border-right: 3px solid var(--primary-color);
  font-size: 16px;
}

.content-section p {
  margin: 10px 0 16px;
  text-align: justify;
}

.content-section ul,
.content-section ol {
  margin: 12px 0 20px;
  padding-right: 27px;
}

.content-section li {
  margin-bottom: 7px;
  padding-right: 4px;
}

pre {
  margin: 18px 0 23px;
  padding: 17px 19px;
  background: var(--code-bg);
  border: none;

  border-left: 5px solid var(--primary-color);
  border-radius: 8px;
  color: var(--code-text);
  font-size: 12px;
  line-height: 1.75;
}

code {
  padding: 2px 6px;
  background: var(--primary-bg);

  border-radius: 4px;
  color: var(--primary-dark);
}

table {
  margin: 18px 0 24px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

th,
td {
  padding: 10px 12px;
  border-color: var(--border-color);
}

thead {
  background: #243447;
}

.note,
.info-box,
.warning,
.warning-box,
blockquote {
  border-radius: 8px;
  line-height: 1.85;
}

@media print {
  body {
    background: #ffffff;
  }

  .cover-page,
  .toc-page,
  .content-section {
    min-height: 257mm;
  }
}

      } </style>
        `;
    htmlContent = htmlContent.replace("</head>", `${styleOverride}</head>`);
  }

  const pdfName = `${language.replace(/\s+/g, "_")}_summary.pdf`;
  const pdfPath = await convertHTMLToPDF(htmlContent, pdfName);
  logger.success(`PDF generated at: ${pdfPath}`);
  return pdfPath;
}
