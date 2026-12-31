/** What a click on a question sends: it uses web research, the local library and the Debate viewer. */
export const debatePrompt = (question: string, sources: number) =>
  `Debate this question: "${question}" Find ${sources} other sources, including ones that disagree with this page. Save the debate to my library and show it to me.`;

/** The question in such a prompt; any other text stays as it is. */
export const questionIn = (prompt: string) => prompt.match(/^Debate this question: "(.+)" Find \d/s)?.[1] ?? prompt;
