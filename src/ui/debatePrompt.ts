/** What a click on a question sends: it uses the web, the library file and the Prefab screen. */
export const debatePrompt = (question: string, sources: number) =>
  `Debate this question: "${question}" Find ${sources} other sources, including ones that disagree with this page. Save the debate to my library and show it to me.`;
