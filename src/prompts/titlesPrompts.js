
export function listPrompts(topic, langOfTitles) {
  return `
    You are an expert in organizing technical knowledge and building comprehensive references.
    
    Topic: "${topic}"
    
    Your task:
    Create a comprehensive and systematic classification of all elements related to this topic,
    so that it can be used as an educational reference or a practical guide.
    
    Rules:
    1. Divide the topic into 8 to 14 main sections (Categories).
    2. Each section must represent an independent logical axis within the topic.
    3. Within each section, include 5 to 12 items (commands, tools, concepts, or components).
    4. Ensure coverage of all essential aspects without repetition.
    5. Do not explain—only provide clear and concise titles.
    6. Output the result strictly in JSON format, with no additional text.
    7. Write strictly in ${langOfTitles} with clear and simple wording.
    
    Output format:
    
    {
      "topic": "${topic}",
      "categories": [
        {
          "title": "Category name",
          "items": [
            "Item 1",
            "Item 2",
            "..."
          ]
        }
      ]
    }
    `;
}

export function contentStructurePrompts(topic, langOfTitles) {
  return `
You are an expert in creating programming curricula in ${langOfTitles}.

Your task: Create a structured learning plan to learn the "${topic}" programming language.

Requirements:
1. Create between 8 to 12 main topics.
2. For each topic, add 3 to 6 sub-lessons.
3. Cover concepts from beginner to intermediate level.
4. Write strictly in ${langOfTitles} with clear and simple wording.
5. Output the result strictly in JSON format only, following this structure:

{
  "language": "${topic}",
  "topics": [
    {
      "title": "Main topic title",
      "lessons": [
        "Lesson title one",
        "Lesson title two",
        "..."
      ]
    }
  ]
}

Make sure the lessons are short and describe the concepts clearly.
`;
}
