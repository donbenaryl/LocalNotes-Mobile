import { QuestionGroup } from "@/types/personality";


export const MIN_SUBMITTING_DISPLAY_MS = 2000;

export const QUESTION_GROUPS: QuestionGroup[] = [
  {
    sectionKey: 'vibeAtmosphere',
    range: '1-4',
    items: [
      { id: 1, question: 'Loud and Lively or Quiet and Peaceful?', leftLabel: 'Loud and Lively', rightLabel: 'Quiet and Peaceful', leftColor: '#EF4444', rightColor: '#3B82F6' },
      { id: 2, question: 'Food-Driven or Atmosphere-Driven?', leftLabel: 'Food-Driven', rightLabel: 'Atmosphere-Driven', leftColor: '#EF4444', rightColor: '#3B82F6' },
      { id: 3, question: 'Visual Aesthetic or Comfort?', leftLabel: 'Visual Aesthetic', rightLabel: 'Comfort', leftColor: '#8B5CF6', rightColor: '#A9A9A9' },
      { id: 4, question: 'Morning Coffee Shop or Late Night Lounge?', leftLabel: 'Morning Coffee Shop', rightLabel: 'Late Night Lounge', leftColor: '#3B82F6', rightColor: '#EF4444' },
    ],
  },
  {
    sectionKey: 'styleBudget',
    range: '5-9',
    items: [
      { id: 5, question: 'Budget-Friendly or Premium Experience?', leftLabel: 'Budget-Friendly', rightLabel: 'Premium Experience', leftColor: '#A9A9A9', rightColor: '#8B5CF6' },
      { id: 6, question: 'Spontaneous Adventure or Well-Planned Day?', leftLabel: 'Spontaneous Adventure', rightLabel: 'Well-Planned Day', leftColor: '#E76E04', rightColor: '#008080' },
      { id: 7, question: 'Group Outing or Solo Exploration?', leftLabel: 'Group Outing', rightLabel: 'Solo Exploration', leftColor: '#F59E0B', rightColor: '#3B82F6' },
      { id: 8, question: 'Popular Spot or Hidden Gem?', leftLabel: 'Popular Spot', rightLabel: 'Hidden Gem', leftColor: '#F59E0B', rightColor: '#E76E04' },
      { id: 9, question: 'Bar Scene or No Alcohol Needed?', leftLabel: 'Bar Scene', rightLabel: 'No Alcohol Needed', leftColor: '#F59E0B', rightColor: '#10B981' },
    ],
  },
  {
    sectionKey: 'placesExploring',
    range: '10-13',
    items: [
      { id: 10, question: 'Stay Close or I Don\'t Mind the Drive?', leftLabel: 'Stay Close', rightLabel: 'I Don\'t Mind the Drive', leftColor: '#A9A9A9', rightColor: '#E76E04' },
      { id: 11, question: 'Cultural Experience or Scenic View?', leftLabel: 'Cultural Experience', rightLabel: 'Scenic View', leftColor: '#10B981', rightColor: '#008080' },
      { id: 12, question: 'Nature or City?', leftLabel: 'Nature', rightLabel: 'City', leftColor: '#10B981', rightColor: '#F59E0B' },
      { id: 13, question: 'Beach Day or Mountain Getaway?', leftLabel: 'Beach Day', rightLabel: 'Mountain Getaway', leftColor: '#F59E0B', rightColor: '#10B981' },
    ],
  },
  {
    sectionKey: 'activitiesExperiences',
    range: '14-15',
    items: [
      { id: 14, question: 'Thrill-Seeking or Low-Key?', leftLabel: 'Thrill-Seeking', rightLabel: 'Low-Key', leftColor: '#EF4444', rightColor: '#3B82F6' },
      { id: 15, question: 'Do It or See It?', leftLabel: 'Do It', rightLabel: 'See It', leftColor: '#E76E04', rightColor: '#008080' },
    ],
  },
];
