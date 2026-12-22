// Reads a YouTube video page: title, channel, full description and, when the video has
// one, the transcript. Recommended videos, ads and comments are left out.
//
// YouTube refuses direct transcript downloads, so the transcript is read from its own
// transcript panel: open it, copy the lines, close it again.

import type { PageInput } from '../shared/types';
import { countWords, truncateWords } from '../shared/util';
import { MAX_WORDS } from './extract';

export interface TranscriptLine {
  /** As shown by YouTube, e.g. "4:05". */
  time: string;
  text: string;
}

export interface VideoDetails {
  title: string;
  channel: string;
  description: string;
  hasCaptions: boolean;
}

const SEGMENTS = 'transcript-segment-view-model, ytd-transcript-segment-renderer';
const PANEL = 'ytd-engagement-panel-section-list-renderer';
const OPEN_BUTTON = 'ytd-video-description-transcript-section-renderer button';
const WORDS_PER_PARAGRAPH = 80;

/** The video id when the URL is a YouTube video, else null. */
export function videoId(href: string): string | null {
  const url = new URL(href);
  if (!/^(www\.|m\.)?youtube\.com$/.test(url.hostname)) return null;
  if (url.pathname === '/watch') return url.searchParams.get('v');
  return url.pathname.match(/^\/(?:shorts|live)\/([\w-]+)/)?.[1] ?? null;
}

/** The video's details, from the data YouTube embeds in the watch page. */
export function parseDetails(html: string): VideoDetails | null {
  const json = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*(?:var |<\/script>)/s)?.[1];
  if (!json) return null;
  try {
    const player = JSON.parse(json);
    const d = player.videoDetails;
    if (!d?.title) return null;
    return {
      title: d.title,
      channel: d.author ?? '',
      description: d.shortDescription ?? '',
      hasCaptions: !!player.captions?.playerCaptionsTracklistRenderer?.captionTracks?.length,
    };
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Polls until `get` returns something, or gives up and returns null. */
async function waitFor<T>(get: () => T | null, ms: number): Promise<T | null> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) {
    const v = get();
    if (v) return v;
  }
  return null;
}

function linesOnPage(): TranscriptLine[] {
  return Array.from(document.querySelectorAll(SEGMENTS), (el) => ({
    time: el.querySelector('.ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp')?.textContent?.trim() ?? '',
    text: (el.querySelector('span[role="text"], .segment-text')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
  })).filter((l) => l.text);
}

const openPanel = () =>
  Array.from(document.querySelectorAll(PANEL)).find(
    (p) => p.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' && p.querySelector(SEGMENTS),
  );

async function readTranscript(): Promise<TranscriptLine[]> {
  if (openPanel()) return linesOnPage(); // the user already has it open
  const button = await waitFor(() => document.querySelector<HTMLElement>(OPEN_BUTTON), 4000);
  if (!button) return [];
  // Lines left over from the previous video must be replaced before we read.
  const key = (lines: TranscriptLine[]) => lines.map((l) => l.text).join('|');
  const old = key(linesOnPage());
  button.click();
  await waitFor(() => (openPanel() && key(linesOnPage()) !== old) || null, 6000);
  // Long transcripts arrive in pieces: wait until the number of lines stops changing.
  let lines = linesOnPage();
  for (let i = 0; i < 20; i++) {
    await sleep(250);
    const now = linesOnPage();
    if (now.length === lines.length) break;
    lines = now;
  }
  openPanel()?.querySelector<HTMLElement>('#visibility-button button, #header button[aria-label]')?.click();
  return key(lines) === old ? [] : lines;
}

/** Details + transcript → page text, remembering the time each paragraph starts. */
export function videoToPage(url: string, d: VideoDetails, lines: TranscriptLine[]): PageInput {
  let text = `Channel: ${d.channel}\n\n## Description\n${d.description.trim() || '(none)'}\n`;
  const parts = [{ label: 'description', start: 0 }];
  if (lines.length) {
    text += '\n## Transcript\n';
    let words = Infinity;
    for (const l of lines) {
      if (words >= WORDS_PER_PARAGRAPH) {
        text += '\n';
        parts.push({ label: l.time, start: text.length });
        words = 0;
      } else {
        text += ' ';
      }
      text += l.text;
      words += countWords(l.text);
    }
  }
  const { text: capped, pct } = truncateWords(text, MAX_WORDS);
  return {
    url,
    title: d.title,
    siteName: 'YouTube',
    text: capped,
    wordCount: countWords(capped),
    coveragePct: pct,
    source: { kind: 'video', label: lines.length ? 'Video transcript' : 'Video description only, no transcript found', parts },
  };
}

let last: { id: string; page: PageInput } | null = null;

export async function readVideo(id: string): Promise<PageInput | null> {
  if (last?.id === id) return last.page;
  const html = await (await fetch(`/watch?v=${encodeURIComponent(id)}`)).text();
  const details = parseDetails(html);
  if (!details) return null;
  const lines = details.hasCaptions ? await readTranscript() : [];
  const page = videoToPage(location.href, details, lines);
  if (lines.length || !details.hasCaptions) last = { id, page };
  return page;
}
