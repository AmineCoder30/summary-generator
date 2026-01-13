
import { generateHTMLDocument } from './src/services/pdfService.js';
import fs from 'fs/promises';

async function test() {
    const data = [{
        title: 'Test Lesson',
        content: `
        <div dir="ltr">
            <h3>Code Example</h3>
            <pre dir="ltr"><code class="language-bash">echo "Hello Prism"</code></pre>
        </div>
        `
    }];

    const html = await generateHTMLDocument('Bash Test', data);
    
    // Check for Prism CSS
    if (!html.includes('prism.css')) {
        console.error('❌ Prism CSS missing');
        process.exit(1);
    }
    
    // Check for Prism JS
    if (!html.includes('prism-core.min.js')) {
        console.error('❌ Prism JS missing');
        process.exit(1);
    }

    // Check for language class
    if (!html.includes('language-bash')) {
        console.error('❌ Language class missing in output'); // It should be preserved from input
        process.exit(1);
    }

    console.log('✅ All Prism.js tags present!');
    await fs.writeFile('output/verify_prism.html', html);
}

test().catch(console.error);
