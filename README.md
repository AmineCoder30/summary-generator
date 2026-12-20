
# 📚 Arabic Programming Language PDF Generator

An automated Node.js tool that uses Google's Gemini API to generate comprehensive educational PDF documents in Arabic about any programming language.

## 🎯 Features

- 🤖 **AI-Powered Content Generation** - Uses Gemini API to create structured, educational content
- 🌍 **Arabic Language Support** - All content is generated in Modern Standard Arabic (الفصحى)
- 📖 **Professional PDF Output** - Beautiful, well-formatted PDFs with:
  - Custom cover page
  - Automatic table of contents
  - Styled headings and paragraphs
  - Code blocks with monospaced fonts
  - Proper Arabic text rendering
  - **Dynamic Theme Colors** - Select your preferred color for the document!
- 🔄 **Modular Architecture** - Clean separation of concerns (`src/` structure)
- ⚡ **Robust Error Handling** - Automatic retries for API rate limits

## 📁 Project Structure

```
sheet_cheat_generator/
├── src/
│   ├── index.js              # Main CLI entry point
│   ├── config/               # Configuration
│   ├── controllers/          # Business logic
│   ├── services/             # External services (Gemini, PDF)
│   ├── utils/                # Shared utilities
│   └── prompts/              # Centralized prompts
├── output/                   # Generated files directory
├── package.json              # Project dependencies and scripts
├── .env                      # Environment variables
└── README.md                 # Documentation
```

## 🚀 Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Google Gemini API Key** - Get yours at [Google AI Studio](https://makersuite.google.com/app/apikey)

### Step 1: Clone or Download

```bash
git clone <repository-url>
cd sheet_cheat_generator
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure API Key

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` and add your Gemini API key:
   ```
   GEMINI_API_KEY=your_actual_api_key_here
   ```

## 💻 Usage

The tool uses `npm run` scripts for different stages of generation.

### 1. Generate Titles (Topics)

First, generate the list of topics for your subject.

```bash
# Default (Arabic)
npm run classify "JavaScript"

# Specify Language of Titles (e.g., English)
npm run classify "JavaScript" -- --lang=english
```

**Output:** `output/classified_titles.json`

### 2. Generate Content

Generate detailed lessons for the topics created in step 1. You can also customize the output color here.

```bash
# Default
npm run content "JavaScript"

# Custom Language & Color (e.g., Green)
npm run content "JavaScript" -- --lang=english --color="#2783ae"
```

**Output:** `output/content.json` and `output/content.html`

### 3. Generate PDF

Convert the generated content into a professional PDF.

```bash
# Default
npm run pdf "JavaScript"

# With Custom Color
npm run pdf "JavaScript" -- --color="#27ae60"
```

**Output:** `output/JavaScript_summary.pdf`

### Insert pages at the beginning of an existing PDF

The `append-pdf.js` utility inserts every page from a second PDF at the
beginning of the original, preserving the additional PDF's page order, and
saves the result to a separate file. Install the project dependencies
(including `pdf-lib`) with `npm install`, then run:

```bash
node append-pdf.js original.pdf additional.pdf output.pdf
```

The original PDF remains unchanged, and the output path must not already exist.
Missing or unreadable files, invalid PDFs, and output write errors are reported
in the terminal.

## 🎨 Color Selection

You can customize the main theme color of the generated PDF by passing the `--color` argument.

- **Hex Codes:** `--color="#e74c3c"` (Red), `--color="#2ecc71"` (Green)
- **Color Names:** `--color="blue"`, `--color="purple"`

## 🛠️ Customization

- **Prompts:** Edit `src/prompts/` to change how the AI generates content.
- **Styling:** The PDF styling is controlled via CSS in `src/services/pdfService.js`.
- **Configuration:** Check `src/config/env.js` for app settings.

## 🐛 Troubleshooting

- **API Rate Limits:** The tool automatically retries on 429 errors, but if you hit limits frequently, try increasing delays in `src/controllers/generationController.js`.
- **Missing Fonts:** Ensure the `fonts/` directory acts as expected. The PDF generation relies on embedded fonts for Arabic support.

## 📜 License

ISC License.
