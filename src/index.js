
import { generateTitles, generateAllContent, createPdfFromHtml } from './controllers/generationController.js';
import logger from './utils/logger.js';

const [,, command, ...args] = process.argv;

function getArg(name) {
    const found = args.find(a => a.startsWith(name + '='));
    return found ? found.split('=')[1] : null;
}

// Simple args parsing
// node src/index.js titles "Javascript" --lang=arabic --type=titles
// node src/index.js content "Javascript" --lang=arabic --type=content

async function main() {
    try {
        if (!command) {
            console.log("Usage: node src/index.js <titles|content|pdf> <Topic> [--lang=<arabic|english>] [--type=<titles|list|content>] [--html=<path>] [--color=<hex/name>]");
            return;
        }

        const topic = args.find(a => !a.startsWith('--'));
        const lang = getArg('--lang') || 'arabic';
        const type = getArg('--type') || (command === 'titles' ? 'titles' : 'content');
        const htmlFile = getArg('--html');
        const color = getArg('--color') || '#AF4796'; // Default purple

        if (!topic) {
            logger.error("Please provide a topic/language name.");
            return;
        }

        if (command === 'titles') {
            await generateTitles(topic, lang, type);
        } else if (command === 'content') {
            await generateAllContent(topic, lang, type, color);
        } else if (command === 'pdf') {
             // If htmlFile is not provided, try default content.html in output
             const path = await import('path');
             const defaultHtml = path.default.join(process.cwd(), 'output', 'content.html');
             await createPdfFromHtml(topic, htmlFile || defaultHtml, color);
        } else {
            logger.error(`Unknown command: ${command}`);
        }

    } catch (error) {
        logger.error("Application error:", error);
        process.exit(1);
    }
}

main();
