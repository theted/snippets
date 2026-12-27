import { createContext, useContext } from 'react';
import type { SnippetId } from '../../types';

/** What every card in a list needs, whatever the layout. */
export type CardActions = {
  theme: string;
  isFavorite: (id: SnippetId) => boolean;
  onDelete: (id: SnippetId) => void;
  onEdit: (id: SnippetId) => void;
  onToggleFavorite: (id: SnippetId) => void;
  onFilterLanguage: (language: string) => void;
  prefetch: (id: SnippetId) => void;
  tagUrl: (tag: string) => string;
  activeTags: string[];
};

export const CardContext = createContext<CardActions | null>(null);

export const useCardActions = (): CardActions => {
  const actions = useContext(CardContext);
  if (!actions) throw new Error('A snippet card needs a CardContext.');
  return actions;
};
