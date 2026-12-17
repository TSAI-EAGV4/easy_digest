// A hand-written sample digest. Used by unit tests and by the UI preview
// (open options.html#preview) to check layout and zoom without calling OpenAI.

import type { DeepCache, Digest } from './types';

export const SAMPLE_DIGEST: Digest = {
  title: 'Why Deep Work Matters in a Distracted World',
  takeaway:
    'Focused, uninterrupted work produces more value than scattered busyness, and it is a skill you can train.',
  three_bullets: [
    'Deep work creates rare, valuable output.',
    'Constant switching quietly drains your attention.',
    'Rituals and limits make focus a habit.',
  ],
  overview_short: 'The article argues that long, focused work beats constant multitasking.',
  overview:
    'The article argues that the ability to focus without distraction is becoming rare just as it becomes more valuable. It explains why shallow work feels productive, what it costs, and how to build routines that protect long stretches of attention.',
  points: [
    {
      id: 'p1',
      heading: 'Focus is a rare skill',
      gist: 'Few people can still focus for long.',
      summary:
        'Most knowledge workers now spend their days in email and chat, so the ability to concentrate for hours has become uncommon.',
      detail:
        'The author notes that open offices, instant messaging and social media have trained people to expect constant input. As a result, sustained concentration is now unusual. Because it is rare, people who can do it stand out, and their work is harder to replace.',
      source_quote: 'the ability to perform deep work is becoming increasingly rare',
    },
    {
      id: 'p2',
      heading: 'Switching has a hidden cost',
      gist: 'Each interruption leaves attention residue.',
      summary:
        'When you switch tasks, part of your attention stays on the old task, so the new one gets less of your thinking.',
      detail:
        'The article explains "attention residue": after checking a message, the mind keeps thinking about it for a while. Even quick checks fragment the day into short, weak sessions. Over a week this adds up to many hours of lower-quality thinking.',
      source_quote: 'part of your attention remains stuck thinking about the original task',
    },
    {
      id: 'p3',
      heading: 'Busyness is not productivity',
      gist: 'Looking busy hides low-value work.',
      summary:
        'Fast replies and full calendars look productive, but they rarely create the results that matter most.',
      detail:
        'Without clear measures of output, people use visible activity as a stand-in for value. Replying fast and attending meetings feel like progress. The author argues this rewards shallow work and pushes deep work to the edges of the day.',
      source_quote: 'busyness as a proxy for productivity',
    },
    {
      id: 'p4',
      heading: 'Build rituals for focus',
      gist: 'Set where, when and how you will focus.',
      summary:
        'Decide in advance where you will work, for how long, and with what rules, so focus does not depend on willpower.',
      detail:
        'The author recommends rituals: a fixed place, a set start time and clear rules such as no internet. Planning these choices ahead means you do not spend willpower deciding each time. Over weeks the ritual itself starts to trigger concentration.',
      source_quote: 'you need your own rituals',
    },
    {
      id: 'p5',
      heading: 'Limit shallow work',
      gist: 'Cap and schedule the shallow tasks.',
      summary:
        'Give email and admin a fixed budget of time each day, and batch them so they do not leak into focus blocks.',
      detail:
        'Shallow tasks are necessary but should be contained. The article suggests deciding how much of the day they may take and scheduling them in batches. This protects the remaining time for deep work and makes trade-offs visible.',
      source_quote: 'schedule every minute of your day',
    },
  ],
  conclusion:
    'Treat deep focus as a trainable skill: protect time for it, measure what it produces, and let shallow work fit around it.',
  coverage_note: '',
};

export const SAMPLE_DEEP: DeepCache = {
  2: {
    p2: {
      id: 'p2',
      blocks: [
        { heading: 'Attention residue', text: 'After a switch, thoughts about the previous task linger and reduce performance on the next one.' },
        { heading: 'Small checks add up', text: 'A quick glance at the inbox can cost several minutes of weaker thinking afterwards.' },
        { heading: 'What to do', text: 'Group communication into set times so long blocks stay uninterrupted.' },
      ],
      figures: ['Sample figure: one interruption, several minutes of weaker focus.'],
      quotes: ['part of your attention remains stuck thinking about the original task'],
    },
  },
};
