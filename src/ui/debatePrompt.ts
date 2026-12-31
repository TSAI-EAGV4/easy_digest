/** Ask the model to research the question and prepare the debate. */
export const debatePrompt = (question: string, sources: number) =>
  `Debate this question: "${question}" Find ${sources} other sources, including ones that disagree with this page.`;

/** The question in such a prompt; any other text stays as it is. */
export const questionIn = (prompt: string) => prompt.match(/^Debate this question: "(.+)" Find \d/s)?.[1] ?? prompt;
