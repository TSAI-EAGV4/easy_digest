import type { SavedDebate } from './types';

export interface DebateDetail extends Omit<SavedDebate, 'sources'> {
  page_position: string;
  arguments: { number: number; text: string }[];
  sources: {
    name: string;
    title: string;
    url: string;
    side: string;
    position: string;
    replies: { argument: number; stance: string; reason: string; quote: string }[];
  }[];
  common_ground: string;
  still_disputed: string;
  left_out: string;
}

export type DebateViewData = { debates: SavedDebate[] } | DebateDetail;
