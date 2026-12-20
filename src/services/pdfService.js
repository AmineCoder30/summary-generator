import puppeteer from "puppeteer";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import logger from "../utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust path to fonts directory (assuming it's at project root/fonts)
const FONTS_DIR = path.resolve(__dirname, "../../fonts");

async function loadFontAsBase64(fontFileName) {
  try {
    const fontPath = path.join(FONTS_DIR, fontFileName);
    const fontBuffer = await fs.readFile(fontPath);
    return fontBuffer.toString("base64");
  } catch (error) {
    logger.warn(`⚠️  Could not load font ${fontFileName}:`, error.message);
    return "";
  }
}

export async function generateHTMLDocument(
  language,
  contentArray,
  mainColor = "#AF4796",
) {
  const currentDate = new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const cairoRegular = await loadFontAsBase64("Cairo-Regular.ttf");
  const cairoBold = await loadFontAsBase64("Cairo-Bold.ttf");
  const robotoRegular = await loadFontAsBase64("Roboto-Regular.ttf");
  const robotoBold = await loadFontAsBase64("Roboto-Bold.ttf");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ملخص ${language}</title>
    <style>
        @font-face {
            font-family: 'Cairo';
            src: url('data:font/ttf;base64,${cairoRegular}') format('truetype');
            font-weight: normal;
            font-style: normal;
        }
        
        @font-face {
            font-family: 'Cairo';
            src: url('data:font/ttf;base64,${cairoBold}') format('truetype');
            font-weight: bold;
            font-style: normal;
        }
        
        @font-face {
            font-family: 'Roboto';
            src: url('data:font/ttf;base64,${robotoRegular}') format('truetype');
            font-weight: normal;
            font-style: normal;
        }
        
        @font-face {
            font-family: 'Roboto';
            src: url('data:font/ttf;base64,${robotoBold}') format('truetype');
            font-weight: bold;
            font-style: normal;
        }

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


 .cover-page {
        position: relative;
        isolation: isolate;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        min-height: 100%;
        padding: 0;
        padding-top: 120px;
        overflow: hidden;
        text-align: center;
        background: #efdb4e;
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
        width: 100%;
        max-height: 500px;
      }

      /* Footer */
      .cover-footer {
        width: 100%;
        margin-top: auto;

        color: var(--muted-color);
        border-top: 1px solid #e9e9e9;

        font-size: 12px;
        font-weight: 600;
        letter-spacing: 1px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      @media (max-width: 600px) {
        .cover-page {
          padding: 0;
        }

        .cover-title {
          font-size: 46px;
          letter-spacing: -2px;
        }

        .cover-subtitle {
          font-size: 16px;
        }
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
}    </style>
    <!-- Prism.js CSS -->
    <link href="https://unpkg.com/prismjs@1.29.0/themes/prism.css" rel="stylesheet" />
</head>
<body>
    <!-- Cover Page -->
    <div class="cover-page">
        <div class="cover-title">ملخص شامل لـ</div>
        <div class="cover-language">${language}</div>
        <div class="cover-subtitle">دليل تعليمي مختصر ومُنظم</div>
        <div class="cover-date">${currentDate}</div>
    </div>
    
    <!-- Table of Contents -->
    <div class="toc-page">
        <div class="toc-title">جدول المحتويات</div>
        ${contentArray
          .map(
            (item, index) =>
              `<div class="toc-item">${index + 1}. ${item.title}</div>`,
          )
          .join("")}
    </div>

    <!-- Content Sections -->
    ${contentArray
      .map(
        (item, index) => `
        <div class="content-section page-break">
            <div class="section-title">${item.title}</div>
            ${item.content}
        </div>
    `,
      )
      .join("")}

    <!-- Prism.js Scripts -->
    <script src="https://unpkg.com/prismjs@1.29.0/components/prism-core.min.js"></script>
    <script src="https://unpkg.com/prismjs@1.29.0/plugins/autoloader/prism-autoloader.min.js"></script>
</body>
</html>`;
}

export async function convertHTMLToPDF(htmlContent, outputFileName) {
  let browser = null;
  try {
    const outputDir = path.join(process.cwd(), "output");
    await fs.mkdir(outputDir, { recursive: true });

    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123 });

    await page.setContent(htmlContent, {
      waitUntil: "networkidle0",
      timeout: 30000,
    });

    // Wait for fonts to load
    await page.evaluateHandle("document.fonts.ready");

    const pdfPath = path.join(outputDir, outputFileName);

    await page.pdf({
      path: pdfPath,
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        right: "20mm",
        bottom: "20mm",
        left: "20mm",
      },
      displayHeaderFooter: false,
    });

    return pdfPath;
  } catch (error) {
    logger.error("Error generating PDF:", error.message);
    throw error;
  } finally {
    if (browser) await browser.close();
  }
}
