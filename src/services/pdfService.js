
import puppeteer from "puppeteer";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust path to fonts directory (assuming it's at project root/fonts)
const FONTS_DIR = path.resolve(__dirname, '../../fonts');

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

export async function generateHTMLDocument(language, contentArray, mainColor = '#AF4796') {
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
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Cairo', 'Arial', sans-serif;
            line-height: 1.8;
            color: #2c3e50;
            background: white;
            padding: 20px;
            font-size: 14px;
            direction: rtl;
            text-align: right;
            
            /* CSS Variables for Color Theme */
            --primary-color: ${mainColor};
            --primary-dark: color-mix(in srgb, var(--primary-color), black 20%);
            --primary-light: color-mix(in srgb, var(--primary-color), white 20%);
            --primary-bg: color-mix(in srgb, var(--primary-color), white 90%);
        }
        
        /* Cover Page */
        .cover-page {
            text-align: center;
            padding: 80px 40px;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            page-break-after: always;
            direction: rtl;
            background: #ffffff;
            position: relative;
            overflow: hidden;
        }

        .cover-title {
            font-size: 22px;
            color: var(--primary-color);
            margin-bottom: 20px;
            font-weight: 400;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .cover-language {
          width: 150px;
        }

        .cover-subtitle {
            font-size: 24px;
            color: var(--primary-dark);
            margin-bottom: 80px;
            font-weight: 400;
            line-height: 1.6;
            padding: 0 40px;
        }

        .cover-date {
            font-size: 16px;
            color: var(--primary-color);
            font-weight: 300;
            padding: 8px 25px;
            border-radius: 30px;
            background: var(--primary-bg);
            border: none;
        }

        /* Table of Contents */
        .toc-page {
            page-break-after: always;
            padding: 50px 40px;
            background: #fafbfc;
        }

        .toc-title {
            font-size: 36px;
            color: var(--primary-dark);
            text-align: center;
            margin-bottom: 50px;
            direction: rtl;
            font-weight: 700;
            position: relative;
            padding-bottom: 20px;
        }

        .toc-title::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 100px;
            height: 4px;
            background: linear-gradient(90deg, transparent, var(--primary-dark), transparent);
            border-radius: 2px;
        }

        .toc-item {
            font-size: 17px;
            color: #2c3e50;
            margin: 18px 0;
            padding-right: 30px;
            direction: rtl;
            text-align: right;
            border-right: 3px solid var(--primary-color);
            line-height: 1.7;
        }

        /* Content */
        .content-section {
            margin-bottom: 45px;
            page-break-inside: avoid;
        }

        .section-title {
            font-size: 26px;
            color: #ffffff;
            margin-bottom: 25px;
            background: var(--primary-color);
            padding: 15px 20px;
            font-weight: 700;
            direction: rtl;
            text-align: right;
            position: relative;
            border-radius: 6px;
        }

        h2 {
            font-size: 21px;
            color: #ffffff;
            margin: 28px 0 16px 0;
            font-weight: 600;
            direction: rtl;
            text-align: right;
            padding: 12px 18px;
            background: var(--primary-dark);
            border-radius: 5px;
        }

        h3 {
            font-size: 19px;
            color: var(--primary-dark);
            margin: 22px 0 12px 0;
            font-weight: 600;
            direction: rtl;
            text-align: right;
            padding: 10px 15px;
            background: var(--primary-bg);
            border-radius: 4px;
        }

        p {
            margin: 12px 0;
            text-align: right;
            direction: rtl;
            line-height: 1.9;
            color: #34495e;
            font-size: 15px;
        }

        ul, ol {
            margin: 18px 0;
            padding-right: 35px;
        }

        li {
            margin: 10px 0;
            line-height: 1.8;
            color: #34495e;
            font-size: 15px;
        }

        pre {
            background: #1a1a1a;
            border: none;
            border-left: 5px solid var(--primary-color);
            border-radius: 8px;
            padding: 18px 22px;
            margin: 25px 0;
            overflow-x: auto;
            direction: ltr !important;
            white-space: pre;
            font-family: 'Roboto Mono', 'Courier New', monospace;
            font-size: 13px;
            color: #f8f8f2;
            line-height: 1.6;
        }

        code {
            font-family: 'Roboto Mono', 'Courier New', monospace;
            font-size: 13px;
            direction: ltr !important;
            white-space: pre-wrap;
            word-wrap: break-word;
            color: var(--primary-dark);
            background: var(--primary-bg);
            padding: 3px 7px;
            border-radius: 4px;
        }

        pre code {
            background: none !important;
            padding: 0;
            border: none;
            color: inherit;
            direction: ltr !important;
        }
        
        b, strong {
            color: #e67e22;
            font-weight: bold;
        }
        
        .page-break {
            page-break-before: always;
        }
        
        @media print {
            body {
                print-color-adjust: exact;
                -webkit-print-color-adjust: exact;
                margin-top: 70px;
                margin-bottom: 40px;
            }
            
            .cover-page, .toc-page {
                page-break-after: always;
            }
            
            .content-section {
                page-break-inside: avoid;
            }
        }
            }
        }
    </style>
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
        ${contentArray.map((item, index) => 
            `<div class="toc-item">${index + 1}. ${item.title}</div>`
        ).join("")}
    </div>

    <!-- Content Sections -->
    ${contentArray.map((item, index) => `
        <div class="content-section page-break">
            <div class="section-title">${item.title}</div>
            ${item.content}
        </div>
    `).join("")}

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
