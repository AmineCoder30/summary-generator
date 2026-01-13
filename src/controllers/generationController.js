
import path from 'path';
import logger from '../utils/logger.js';
import { generateContent } from '../services/geminiService.js';
import { listPrompts, contentStructurePrompts } from '../prompts/titlesPrompts.js';
import { listContentPrompts, lessonContentPrompts } from '../prompts/contentPrompts.js';
import { saveJson, saveText, ensureDir, fileExists, readJson, readFile } from '../utils/fileUtils.js';
import { generateHTMLDocument, convertHTMLToPDF } from '../services/pdfService.js';

const OUTPUT_DIR = path.join(process.cwd(), 'output');

export async function generateTitles(language, outputLanguage = 'arabic', type = 'titles') {
  logger.info(`🧠 Generating structured ${type} for ${language} in ${outputLanguage}...`);

  let prompt;
  if (type === 'list') {
    prompt = listPrompts(language, outputLanguage);
  } else {
    prompt = contentStructurePrompts(language, outputLanguage);
  }

  try {
    const structured = await generateContent(prompt);
    
    await ensureDir(OUTPUT_DIR);
    
    const baseName = type === 'titles' ? 'classified_titles.json' : `classified_${type}.json`;
    const outPath = path.join(OUTPUT_DIR, baseName);
    
    await saveJson(outPath, structured);
    
    if (type === 'titles' && structured?.topics) {
      const titles = structured.topics.map((t) => t?.title).filter(Boolean);
      if (titles.length > 0) {
        const titlesPath = path.join(OUTPUT_DIR, `${language.toLowerCase()}_titles.txt`);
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

async function generateBatch(formattedBatch, language, outputLanguage, type, batchSize) {
  const batchDetails = formattedBatch.map(
      (item, idx) => `Lesson ${idx + 1}: "${item.lesson}" (Topic: "${item.topic}")`
  ).join("\n");

  let prompt;
  if (type === 'list') {
     prompt = listContentPrompts(batchDetails, language, outputLanguage, batchSize);
  } else {
     prompt = lessonContentPrompts(batchDetails, language, outputLanguage, batchSize);
  }

  const response = await generateContent(prompt);
  
  if (!Array.isArray(response) || response.length !== batchSize) {
      throw new Error(`Invalid batch output: Expected array of matching length ${batchSize}, got ${response?.length}`);
  }

  return response.map((item, idx) => ({
      title: `${formattedBatch[idx].topic} — ${formattedBatch[idx].lesson}`,
      topic: formattedBatch[idx].topic,
      lesson: formattedBatch[idx].lesson,
      content: item.content || item.description // Handle both content and list types
  }));
}


export async function generateAllContent(language, outputLanguage = 'arabic', type = 'content', mainColor = '#AF4796') {
  const titlesPath = path.join(OUTPUT_DIR, 'classified_titles.json');
  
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
  const contentJsonPath = path.join(OUTPUT_DIR, 'content.json');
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
      existingResults.filter(r => r.title && r.content).map(r => r.title)
  );
  
  const remainingTasks = allTasks.filter(t => !completedTitles.has(`${t.topic} — ${t.lesson}`));
  
  const total = allTasks.length;
  const remaining = remainingTasks.length;
  const batchSize = 4;
  
  logger.info(`🚀 Starting generation: ${total} total, ${total - remaining} done, ${remaining} to go.`);

  const allResults = [...existingResults];

  for (let i = 0; i < remaining; i += batchSize) {
      const batch = remainingTasks.slice(i, i + batchSize);
      
      try {
        logger.log(`📘 Generating batch ${Math.ceil((i + 1)/batchSize)}...`);
        const batchResults = await generateBatch(batch, language, outputLanguage, type, batch.length);
        allResults.push(...batchResults);
        
        // Save intermediate
        await saveJson(contentJsonPath, allResults);
        logger.success(`Saved batch progress.`);
        
        // Rate limit
        if (i + batchSize < remaining) {
            await new Promise(r => setTimeout(r, 4000));
        }

      } catch (error) {
          logger.error(`Failed to generate batch starting at index ${i}:`, error.message);
          // Don't stop entirely, just log (or you could throw to stop)
      }
  }
  
  if (type === 'content') {
     // Generate HTML and PDF automatically for content
     const htmlContent = await generateHTMLDocument(language, allResults, mainColor);
     const htmlPath = path.join(OUTPUT_DIR, 'content.html');
     await saveText(htmlPath, htmlContent);
     
     const pdfName = `${language.replace(/\s+/g, '_')}_summary.pdf`;
     try {
        const pdfPath = await convertHTMLToPDF(htmlContent, pdfName);
        logger.success(`PDF generated at: ${pdfPath}`);
     } catch (err) {
        logger.error(`Failed to generate PDF: ${err.message}`);
     }
  }

  return allResults;
}

export async function createPdfFromHtml(language, htmlPath, mainColor = '#AF4796') {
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
    if (htmlContent.includes('</body>')) {
        const styleOverride = `
        <style>
        :root {
            --primary-color: ${mainColor} !important;
            --primary-dark: color-mix(in srgb, ${mainColor}, black 20%) !important;
            --primary-light: color-mix(in srgb, ${mainColor}, white 20%) !important;
            --primary-bg: color-mix(in srgb, ${mainColor}, white 90%) !important;
        }
        /* Override hardcoded classes if they don't use variables yet (legacy support) */
        .cover-title, .cover-date, .toc-item { color: var(--primary-color) !important; border-color: var(--primary-color) !important; }
        .cover-subtitle { color: var(--primary-dark) !important; }
        .cover-author { background: var(--primary-color) !important; }
        .section-title { background: var(--primary-color) !important; }
        h2 { background: var(--primary-dark) !important; }
        h3 { color: var(--primary-dark) !important; background: var(--primary-bg) !important; }
        pre { border-left-color: var(--primary-color) !important; }
        code { color: var(--primary-dark) !important; background: var(--primary-bg) !important; }
        </style>
        `;
        htmlContent = htmlContent.replace('</head>', `${styleOverride}</head>`);
    }

    const pdfName = `${language.replace(/\s+/g, '_')}_summary.pdf`;
    const pdfPath = await convertHTMLToPDF(htmlContent, pdfName);
    logger.success(`PDF generated at: ${pdfPath}`);
    return pdfPath;
}
