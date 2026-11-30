import type { ModuleManifest } from '../contract/ModuleManifest';
import { notesCard } from './notesCard';
import { DetailsNote, SummaryNote } from './WorkoutNote';

export const workoutNote: ModuleManifest = {
  id: 'workoutNote',
  icon: 'note.text',
  section: 'progress',
  isOnByDefault: false,
  presets: ['gym', 'all'],
  stage: 'mvp',
  cards: [notesCard],
  slots: { 'summary.end': SummaryNote, 'details.end': DetailsNote },
};
