/** What a click on a question sends: it uses web research, the local library and the Debate viewer. */
export const debatePrompt = (question: string, sources: number) =>
  `Debate this question: "${question}" Find ${sources} other sources, including ones that disagree with this page. Save the debate to my library and show it to me.`;

/** The question in such a prompt; any other text stays as it is. */
export const questionIn = (prompt: string) => prompt.match(/^Debate this question: "(.+)" Find \d/s)?.[1] ?? prompt;

/** Sent after the user has allowed a change that the server refused. */
export const RETRY: Record<string, string> = {
  save_debate: 'Library access is Full now. Save this debate to my library and show it to me.',
  update_debate: 'Library access is Full now. Make that change to the debate and show it to me.',
  delete_debate: 'Library access is Full now. Delete this debate from my library.',
};
