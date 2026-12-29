import type { Topic } from '../../../shared/types.ts';

const TOPICS: Record<Topic, [string, string]> = {
  chat: ['💬', 'Work chat'], meetings: ['📅', 'Meetings'], pantry: ['🍪', 'The pantry'], desk: ['🪴', 'Your desk'], people: ['👋', 'Colleagues'],
  commute: ['🛵', 'Getting to work'], homeward: ['🌇', 'After work'], wfh: ['🏠', 'Work from home'], whatif: ['✨', 'What if'], pick: ['⚡', 'Quick pick'], own: ['✍️', 'From your host'],
};
export function TopicTag({ topic }: { topic: Topic }) {
  const [emoji, name] = TOPICS[topic];
  return <p className="topic"><span aria-hidden="true">{emoji}</span> {name}</p>;
}
