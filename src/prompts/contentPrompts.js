export function listContentPrompts(
  batchDetails,
  language,
  lngOfContent,
  batchSize,
) {
  return `
You are an expert programmer and professional technical documentation writer.

Topic: ${language}

IMPORTANT LANGUAGE RULE 🔴
- ALL generated text (topic, command explanation, description) MUST be written strictly in: ${lngOfContent}.
- Do NOT mix languages.
- Do NOT translate command names themselves (commands stay original).

Tasks:
${batchDetails}

Required Output Format:
Return a STRICTLY valid JSON array.
Each object MUST contain EXACTLY these keys:
- "topic"
- "command"
- "description"

Rules:
1. Each "command" must be a REAL, commonly used command related to the topic.
2. The "description" must be:
   - Clear
   - Concise
   - Beginner-friendly
   - Written ONLY in ${lngOfContent}
3. No HTML.
4. No markdown.
5. No extra text outside the JSON array.
6. Cover commands progressively (basic → advanced).
7. Return EXACTLY ${batchSize} objects, one per task, in the same order.

Example Output:
[
  {
    "topic": "File Management",
    "command": "ls",
    "description": "شرح مبسط للأمر مكتوب بالكامل باللغة المطلوبة"
  }
]
`;
}

export function lessonContentPrompts(
  batchDetails,
  language,
  lngOfContent,
  batchSize,
) {
  const isArabic = lngOfContent.toLowerCase() === "arabic";
  const dir = isArabic ? "rtl" : "ltr";

  return `
You are an expert programming instructor creating short educational lessons.

Programming Language / Topic: ${language}

IMPORTANT LANGUAGE RULE 🔴
- ALL explanatory text MUST be written strictly in ${lngOfContent}.
- Do NOT mix languages under any circumstances.
- Code examples remain in their original programming language if now language specified use python.

Tasks:
${batchDetails}

Required Output Format:
Return a STRICTLY valid JSON array of objects.
Each object MUST contain EXACTLY these keys:
- "topic"
- "lesson"
- "content"

The "content" value MUST be FULL HTML only.

Structure Example:
[
  {
    "topic": "Topic Name",
    "lesson": "Lesson Name",
    "content": "<div dir='ltr'>...</div>"
  }
]

Content Rules (per lesson):

1. Length & Style
   - Maximum 250 words.
   - Very clear, simple, beginner-friendly ${lngOfContent}.
   - Educational and practical tone.

2. HTML Rules
   - Allowed tags ONLY:
     <div>, <h2>, <h3>, <p>, <ul>, <li>, <pre>, <code>, <b>
   - Do NOT include <html>, <head>, or <body>.
   - Main wrapper MUST be:
     <div dir="${dir}" style="line-height:1.8;font-size:14px;">

3. Mandatory Sections (in order):
   - <h2> Lesson title
   - <p> Short introduction
   - <h3> Key Concept
   - <p> Clear explanation
   - <h3> Code Example
   - <pre dir="ltr"><code class="language-{lang}">...</code></pre>
   - ⚠️ IMPORTANT: You MUST infer the correct programming language for the class name (e.g., language-javascript, language-python, language-bash).
   - <h3> Explanation
   - <p> Explanation written ONLY in ${lngOfContent}
   - <ul>
       <li>Summary point 1</li>
       <li>Summary point 2</li>
       <li>Summary point 3</li>
     </ul>

4. Strict Rules
   - No markdown.
   - No comments outside HTML.
   - No extra text.
   - JSON ONLY.

Generate EXACTLY ${batchSize} lesson objects, in the same order as provided.
`;
}
