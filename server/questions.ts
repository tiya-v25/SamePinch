import type { Question, Topic } from '../shared/types.ts';
import { shuffle, type Rng } from './random.ts';

// House rules for writing a question:
//  1. Anyone in the office can answer it on day one. No inside knowledge.
//  2. Nothing about looks, dating, pay, religion, politics or a named colleague.
//  3. No right answer. The fun is in finding out who agrees with you.
const scale = (topic: Topic, id: string, prompt: string, low: string, high: string, short: string): Question => ({ id, kind: 'scale', topic, prompt, low, high, short });
const choice = (topic: Topic, id: string, prompt: string, options: string[], short: string): Question => ({ id, kind: 'choice', topic, prompt, options, short });

export const QUESTIONS: Question[] = [
  scale('chat', 'noted', 'Someone replies “Noted.” How cold is that?', 'Warm hug', 'Ice age', 'Replying “Noted.” is this cold'),
  scale('chat', 'hi', 'They message “hi” and then… nothing. How annoying?', 'Didn’t notice', 'Blocked', 'Just saying “hi” in chat is this annoying'),
  scale('chat', 'voice-note', 'A 3-minute voice note arrives. How do you feel?', 'Podcast time', 'I’m not opening it', 'Dread at a 3-minute voice note'),
  scale('chat', 'typing-dots', 'You see “typing…” for five minutes. How nervous are you?', 'Not at all', 'Packing my desk', 'Nerves at “typing…”'),
  scale('chat', 'thumbs-up', 'A single thumbs up as a reply. How rude is it?', 'Perfectly polite', 'I’m hurt', 'A lone thumbs up is this rude'),
  scale('chat', 'emoji-boss', 'Sending your manager a laughing emoji. How brave?', 'Everyday stuff', 'Hero', 'Laughing emoji to a manager is this brave'),
  scale('chat', 'unread', 'How many unread messages can you live with?', 'Zero, always', 'I’ve lost count', 'Peace with unread messages'),
  scale('chat', 'reply-all', 'Someone hits “reply all” by mistake. How much do you enjoy it?', 'Poor thing', 'Best day ever', 'Joy at a “reply all” accident'),
  scale('chat', 'kindly', '“Kindly do the needful.” How do you feel?', 'Respected', 'Haunted', 'Feelings about “do the needful”'),
  choice('chat', 'ok', 'Your manager replies “ok.” What does it mean?', ['It means ok', 'They’re busy', 'I messed up', 'Updating my CV'], 'A manager’s “ok.” means'),
  choice('chat', 'group-chat', 'Ban one thing from the office group chat.', ['Good morning pics', 'Twenty “+1”s', 'Forwards', '“Gentle reminder”'], 'Banned from the group chat'),
  choice('chat', 'wrong-group', 'You just sent a meme to the wrong work group.', ['Delete, delete', 'Own it', '“Sorry, my cousin”', 'New city, new name'], 'Meme in the wrong group'),
  choice('chat', 'boss-call', '“Can we talk?” from your manager. First thought?', ['I’m in trouble', 'A new project', 'Good news?', 'Who told them?'], '“Can we talk?” means'),
  choice('chat', 'fav-reply', 'Your most used work reply?', ['“Noted”', '“On it!”', '“Sure”', 'Thumbs up'], 'Most used reply'),
  choice('chat', 'seen', 'You read a message and forgot to answer. Now what?', ['“Just saw this!”', 'Reply after a week', 'React and run', 'Hope they forget'], 'After forgetting to reply'),
  choice('chat', 'email-end', 'How do you end an email?', ['“Regards”', '“Thanks!”', '“Best”', 'Just my name'], 'Ending an email'),
  choice('chat', 'good-morning', 'Someone posts “Good morning team!” You…', ['Say it back', 'Send a sticker', 'Mute the group', 'Wasn’t awake'], 'After “Good morning team!”'),
  choice('chat', 'typo', 'You spot a typo just after sending.', ['Edit it fast', 'Send “*their”', 'Leave it', 'Delete and resend'], 'After a typo'),

  scale('meetings', 'quick-call', '“Quick call?” at 6:58 pm. How illegal is this?', 'Totally fine', 'Straight to jail', 'A “quick call?” at 6:58 pm is this illegal'),
  scale('meetings', 'meeting-email', 'How many of your meetings could have been an email?', 'None', 'All of them', 'Meetings that could’ve been an email'),
  scale('meetings', 'camera', 'Camera off in a five-person call. How okay is it?', 'Rude', 'My right', 'Camera off in a small call is this okay'),
  scale('meetings', 'small-talk', 'Small talk before a meeting starts. Love it or leave it?', 'Please, silence', 'Best part', 'Loving pre-meeting small talk'),
  scale('meetings', 'mute', '“You’re on mute.” How often is it you?', 'Never me', 'Every single time', 'Being the one on mute'),
  scale('meetings', 'notes', 'How useful are your meeting notes the next day?', 'What notes?', 'Work of art', 'My meeting notes are this useful'),
  scale('meetings', 'back-to-back', 'Four meetings in a row. How much of you is left?', 'Just a chair', 'Fresh as ever', 'Left of me after four meetings'),
  scale('meetings', 'screen-share', 'How many tabs are open when you share your screen?', 'Three, neatly', 'It’s a forest', 'Tabs open while sharing'),
  scale('meetings', 'early', 'A meeting ends 20 minutes early. How happy are you?', 'Oh, nice', 'Dancing', 'Joy when a meeting ends early'),
  scale('meetings', 'agenda', 'A meeting with no agenda. How bad is it?', 'Let’s vibe', 'Cancel it', 'A meeting with no agenda is this bad'),
  choice('meetings', 'circle-back', '“Let’s circle back on this” really means…', ['We’ll talk later', 'We’ll never talk', 'I wasn’t listening', 'Please stop'], '“Let’s circle back” means'),
  choice('meetings', 'popup', 'A private message pops up while they share their screen. You…', ['Look away', 'Read it all', 'Warn them', 'Pretend to lag'], 'When a private message pops up'),
  choice('meetings', 'late-join', 'You’re late to a call. What’s your line?', ['“Sorry, last call ran over”', '“Wifi issues”', 'Join silently', '“Hello, am I audible?”'], 'Late to a call'),
  choice('meetings', 'awkward', 'The call is over, but nobody hangs up. You…', ['Wave a lot', 'Say bye three times', 'Leave first', 'Wait for the host'], 'Ending a call'),
  choice('meetings', 'questions', '“Any questions?” at the end of a long meeting.', ['Total silence', 'I have one', 'Glare at whoever asks', 'Already left'], '“Any questions?”'),
  choice('meetings', 'animal', 'If meetings were an animal?', ['Sloth', 'Goldfish', 'Parrot', 'Octopus'], 'Meetings as an animal'),
  choice('meetings', 'first-slide', 'The presentation has 80 slides. You…', ['Make chai', 'Count them', 'Take notes', 'Look very interested'], 'An 80-slide deck'),
  choice('meetings', 'brainstorm', 'In a brainstorm, you are the one who…', ['Has wild ideas', 'Writes it all down', 'Says “but how?”', 'Brings snacks'], 'My brainstorm role'),

  scale('pantry', 'fish', 'Microwaving fish in the office pantry. How bad?', 'Bon appétit', 'Call security', 'Microwaving fish at work is this bad'),
  scale('pantry', 'last-biscuit', 'Taking the last biscuit without asking. How big a crime?', 'Finders keepers', 'Life sentence', 'Taking the last biscuit is this criminal'),
  scale('pantry', 'desk-lunch', 'Eating lunch alone with a video on. Sad or elite?', 'Sad', 'Elite', 'Solo lunch with a video is this elite'),
  scale('pantry', 'label', 'Writing your name on your food in the fridge. How needed?', 'We’re all friends', 'It’s war', 'Need to label fridge food'),
  scale('pantry', 'chai-count', 'How many chais is too many in one workday?', 'One', 'No such thing', 'Chai limit'),
  scale('pantry', 'share-fries', 'Someone takes a fry from your plate without asking. How okay?', 'Take two', 'Friendship over', 'Anger at a stolen fry'),
  scale('pantry', 'second-lunch', 'Second breakfast at 11 am. How normal is it?', 'Never', 'It’s tradition', 'Second breakfast is this normal'),
  scale('pantry', 'dishes', 'A dirty mug sits in the sink for a week. How angry are you?', 'What mug?', 'Making a poster', 'Anger at the dirty mug'),
  choice('pantry', 'free-food', 'Free food in the pantry! You are…', ['Already there', 'Going casually', 'Waiting for a buddy', 'Asking for a plate'], 'When there’s free food'),
  choice('pantry', 'fuel', 'What are you running on?', ['Chai', 'Filter coffee', 'Cold coffee', 'Pure willpower'], 'Running on'),
  choice('pantry', 'team-lunch', 'Team lunch. Who picks the place?', ['Me, obviously', 'Anyone but me', 'Whoever’s hungriest', 'We vote, then argue'], 'Who picks team lunch'),
  choice('pantry', 'snack', 'Best office snack?', ['Samosa', 'Biscuits', 'Chips', 'Fruit, honestly'], 'Best office snack'),
  choice('pantry', 'tiffin', 'Someone opens a very good-smelling lunch. You…', ['“What’s that?”', 'Move closer', 'Offer a trade', 'Suffer quietly'], 'A great-smelling lunch'),
  choice('pantry', 'cake', 'Office cake cutting. Which piece do you want?', ['The corner', 'Most cream', 'A tiny one', 'The box after'], 'Cake piece'),
  choice('pantry', 'last-coffee', 'You finish the last of the coffee. You…', ['Make more', 'Walk away', 'Blame someone', 'Leave a note'], 'After the last coffee'),
  choice('pantry', 'chai-with', 'What goes best with chai?', ['Biscuit', 'Samosa', 'Gossip', 'Silence'], 'Best with chai'),
  choice('pantry', 'order', 'The food order arrives wrong. You…', ['Eat it anyway', 'Swap with someone', 'Complain', 'Call it fusion'], 'Wrong food order'),

  scale('desk', 'messy', 'How messy is your desk right now?', 'Showroom', 'Lost a sandwich once', 'Desk mess'),
  scale('desk', 'ac', 'What temperature war side are you on?', 'I’m freezing', 'I’m melting', 'AC war side'),
  scale('desk', 'headphones', 'Headphones on, no music playing. How often?', 'Never', 'Daily trick', 'Fake headphone time'),
  scale('desk', 'loud-typing', 'Someone types very loudly. How much does it bother you?', 'Like rain', 'Like drilling', 'Loud typing bothers me'),
  scale('desk', 'stationery', 'How many office pens have ended up at your home?', 'None, I swear', 'I own a shop', 'Office pens at home'),
  choice('desk', 'wifi', 'The office wifi dies. First thought?', ['Chai time', 'Hotspot on', 'I didn’t save', 'Home time?'], 'When the wifi dies'),
  choice('desk', 'best-seat', 'Pick the best seat in any office.', ['By the window', 'Under the AC', 'Next to the pantry', 'Far from everyone'], 'Best seat in the office'),
  choice('desk', 'plant', 'The office plant has died. Who did it?', ['Too much water', 'The AC', 'Loneliness', 'Me. Sorry.'], 'Who killed the office plant'),
  choice('desk', 'desk-item', 'One thing your desk can’t live without?', ['Water bottle', 'Sticky notes', 'Snacks', 'A second screen'], 'Desk essential'),
  choice('desk', 'wallpaper', 'Your laptop wallpaper is…', ['A mountain', 'The default', 'My pet or family', 'Hidden by icons'], 'Laptop wallpaper'),
  choice('desk', 'noise', 'Best background sound for work?', ['Lo-fi', 'Office chatter', 'Old songs', 'Total silence'], 'Work soundtrack'),
  choice('desk', 'chair', 'Someone took your chair. You…', ['Take theirs', 'Find another', 'Announce it', 'Stand, dramatically'], 'After losing my chair'),
  choice('desk', 'password', 'How do you remember passwords?', ['Password manager', 'Same one, sorry', 'A sticky note', '“Forgot password”'], 'Remembering passwords'),
  choice('desk', 'printer', 'The printer stops working. You…', ['Restart it', 'Talk to it', 'Call IT', 'Go paperless'], 'Printer trouble'),

  scale('people', 'birthday', 'The whole office sings you happy birthday. How do you feel?', 'Hide me', 'Main character', 'Enjoying the office birthday song'),
  scale('people', 'name-forget', 'You forgot a colleague’s name after a year. How doomed are you?', 'Just ask', 'Hide forever', 'Doom of a forgotten name'),
  scale('people', 'two-waves', 'You wave back at someone who wasn’t waving at you. How bad?', 'Shrug', 'Move cities', 'Pain of the wrong wave'),
  scale('people', 'photo', '“Everyone together for a photo!” How fast are you there?', 'Behind the plant', 'Front row', 'Speed to a group photo'),
  scale('people', 'dance', 'Office party, music starts. How likely are you to dance?', 'I’ll hold bags', 'Try stopping me', 'Dancing at the office party'),
  scale('people', 'gossip', 'How good are you at keeping office gossip to yourself?', 'Told three people', 'Locked vault', 'Keeping gossip in'),
  choice('people', 'lift', 'The lift opens. It’s the CEO.', ['Small talk', 'Phone out', 'I’ll take the stairs', 'Pitch my idea'], 'In a lift with the CEO'),
  choice('people', 'new-joiner', 'A new person sits next to you. You…', ['Say hi first', 'Smile and freeze', 'Message them', 'Wait for lunch'], 'Meeting a new joiner'),
  choice('people', 'secret-santa', 'Worst Secret Santa gift?', ['A mug', 'A diary', 'Scented candle', 'A used pen'], 'Worst Secret Santa gift'),
  choice('people', 'party-role', 'At an office party, you are…', ['On the dance floor', 'Near the food', 'Taking photos', 'Home by nine'], 'My office party role'),
  choice('people', 'birthday-plan', 'Your work birthday, ideally?', ['Big cake', 'Quiet lunch', 'Day off', 'Nobody knows'], 'Ideal work birthday'),
  choice('people', 'team-day', 'Pick a team outing.', ['Bowling', 'Trek', 'Escape room', 'Long lunch'], 'Team outing'),
  choice('people', 'secret-talent', 'Your hidden office talent?', ['Fixing the AC', 'Finding free food', 'Remembering names', 'Looking busy'], 'Hidden talent'),
  choice('people', 'compliment', 'Best compliment at work?', ['“That was so clear”', '“You’re fun”', '“You saved us”', '“Take the day off”'], 'Best compliment'),
  choice('people', 'group-photo', 'In group photos, you are…', ['Front and centre', 'Eyes closed', 'At the back', 'Behind the camera'], 'Group photo role'),
  choice('people', 'advice', 'Best advice for a new joiner?', ['Ask everything', 'Find the snacks', 'Learn the names', 'Mute the group'], 'Advice for a new joiner'),

  scale('commute', 'five-minutes', 'You say “5 minutes away.” How true is it?', 'Still at home', 'At the door', 'Truth in “5 minutes away”'),
  scale('commute', 'traffic', 'How much of your personality is complaining about traffic?', 'None', 'All of it', 'Traffic in my personality'),
  scale('commute', 'window', 'The perfect song and a window seat. How much of a movie star are you?', 'Just tired', 'Lead role', 'Movie star on the commute'),
  scale('commute', 'alarm', 'How many alarms does it take to get you up?', 'I wake up alone', 'It’s a concert', 'Alarms I need'),
  choice('commute', 'late-reason', 'Best excuse for being late?', ['Traffic', 'Alarm didn’t ring', 'Rain', 'The lift was full'], 'Late excuse'),
  choice('commute', 'ride', 'The best way to get to work?', ['Metro', 'My own ride', 'Cab nap', 'Bed to desk'], 'Best commute'),
  choice('commute', 'podcast', 'On the way to work, you…', ['Listen to music', 'Sleep', 'Plan the day', 'Regret sleeping late'], 'On the commute'),
  choice('commute', 'rain', 'It’s pouring at 9 am. You…', ['“WFH today”', 'Leave early', 'Wait with chai', 'Enjoy the drama'], 'A rainy 9 am'),
  choice('commute', 'floor', 'Your floor is the third. You take…', ['The lift', 'The stairs', 'Stairs, only down', 'Whoever’s moving'], 'Third floor choice'),

  scale('homeward', 'six-sharp', 'Leaving at 6 sharp. How guilty do you feel?', 'Not even a bit', 'I tiptoe out', 'Guilt when leaving at 6 sharp'),
  scale('homeward', 'monday', 'Monday, 10 am. What’s your battery at?', '1%', 'Fully charged', 'Monday 10 am battery'),
  scale('homeward', 'sunday', 'Sunday, 8 pm. How strong is the Monday feeling?', 'Feeling fine', 'Full dread', 'Sunday evening dread'),
  scale('homeward', 'laptop-close', 'How loudly do you close your laptop on Friday?', 'Gently', 'Neighbours heard', 'Friday laptop slam'),
  scale('homeward', 'ooo', 'On holiday. How often do you check work messages?', 'Laptop? What laptop?', 'From the beach', 'Checking work on holiday'),
  choice('homeward', 'friday', 'Friday, 5 pm. Be honest.', ['Still working', 'Looking busy', 'Planning dinner', 'Gone in spirit'], 'Friday, 5 pm'),
  choice('homeward', 'weekend', 'Perfect weekend?', ['Full sleep', 'Quick trip', 'Friends all day', 'Home and food'], 'Perfect weekend'),
  choice('homeward', 'holiday', 'Two days off, out of nowhere. You go to…', ['Mountains', 'Beach', 'My parents’ home', 'My bed'], 'Surprise days off'),
  choice('homeward', 'after-work', 'First thing after work?', ['Food', 'Nap', 'Scroll', 'Gym, I promise'], 'First thing after work'),
  choice('homeward', 'monday-fix', 'What would fix Mondays?', ['Start at noon', 'Free breakfast', 'No meetings', 'Make it Sunday'], 'Fix for Mondays'),
  choice('homeward', 'leave-note', 'You’re taking a sick day. Your message is…', ['Two words', 'A full story', 'A photo of medicine', 'Sent at 6 am'], 'Sick day message'),

  scale('wfh', 'pajamas', 'Pyjamas below, formal shirt above. How often?', 'Never', 'It’s my uniform', 'Pyjamas on calls'),
  scale('wfh', 'doorbell', 'The doorbell rings while you’re presenting. How bad is it?', 'Natural charm', 'End of career', 'Doorbell while presenting'),
  scale('wfh', 'bed', 'Working from bed. How productive is it really?', 'I’m asleep', 'Peak me', 'Work from bed'),
  choice('wfh', 'wfh-lunch', 'Lunch when working from home?', ['Proper meal', 'Standing at the fridge', 'Order in', 'At 4 pm'], 'Work from home lunch'),
  choice('wfh', 'background', 'Your video call background?', ['Blur', 'A fake beach', 'My real room', 'A wall, only a wall'], 'Video background'),
  choice('wfh', 'wfh-spot', 'Where do you really work at home?', ['Desk', 'Bed', 'Dining table', 'Everywhere'], 'Home work spot'),
  choice('wfh', 'noises', 'What will your team hear on your call?', ['Pressure cooker', 'A dog', 'Traffic', 'Family drama'], 'Heard on my calls'),

  choice('whatif', 'superpower', 'Pick one office superpower.', ['Mute anyone', 'Skip Mondays', 'Perfect wifi', 'Endless snacks'], 'Office superpower'),
  choice('whatif', 'save-one', 'The office closes tomorrow. What do you take?', ['My chair', 'Coffee machine', 'Pantry snacks', 'The people'], 'Saved from the office'),
  choice('whatif', 'extra-hour', 'You get one extra hour every day. Use it for…', ['Sleep', 'A hobby', 'Family', 'More scrolling'], 'One extra hour'),
  choice('whatif', 'new-room', 'The office adds one new room. Pick it.', ['Nap room', 'Games room', 'Garden', 'Library'], 'New office room'),
  choice('whatif', 'pet', 'Which office pet?', ['Dog', 'Cat', 'Fish', 'A very calm cow'], 'Office pet'),
  choice('whatif', 'theme-song', 'The office needs a theme song. It should be…', ['Old Bollywood', 'Techno', 'Lift music', 'A ringtone'], 'Office theme song'),
  choice('whatif', 'movie', 'Your week as a movie genre?', ['Comedy', 'Thriller', 'Disaster', 'Slow art film'], 'My week as a movie'),
  choice('whatif', 'robot', 'A robot takes one of your tasks. Which one?', ['Emails', 'Meetings', 'Spreadsheets', 'Small talk'], 'A task for the robot'),
  choice('whatif', 'time-travel', 'Go back to your first day. What do you tell yourself?', ['Relax', 'Take the good desk', 'Save the file', 'Learn the names'], 'Advice to first-day me'),
  choice('whatif', 'island', 'Stuck on an island with one office item.', ['Water cooler', 'Whiteboard', 'Extension cord', 'The snack box'], 'Office item on an island'),

  choice('pick', 'samosa-pizza', 'Samosa or pizza?', ['Samosa', 'Pizza'], 'Samosa or pizza'),
  choice('pick', 'chai-coffee', 'Chai or coffee, forever?', ['Chai', 'Coffee'], 'Chai or coffee'),
  choice('pick', 'early-late', 'Early bird or night owl?', ['Early bird', 'Night owl'], 'Early or late'),
  choice('pick', 'call-text', 'A call or a message?', ['Call me', 'Message me'], 'Call or message'),
  choice('pick', 'mountain-beach', 'Mountains or beach?', ['Mountains', 'Beach'], 'Mountains or beach'),
  choice('pick', 'window-aisle', 'Window or aisle?', ['Window', 'Aisle'], 'Window or aisle'),
  choice('pick', 'sweet-spicy', 'Sweet or spicy?', ['Sweet', 'Spicy'], 'Sweet or spicy'),
  choice('pick', 'plan-flow', 'Plan everything or go with the flow?', ['Plan', 'Flow'], 'Plan or flow'),
  choice('pick', 'dog-cat', 'Dogs or cats?', ['Dogs', 'Cats'], 'Dogs or cats'),
  choice('pick', 'book-film', 'The book or the film?', ['Book', 'Film'], 'Book or film'),
  choice('pick', 'summer-winter', 'Summer or winter?', ['Summer', 'Winter'], 'Summer or winter'),
  choice('pick', 'office-home', 'Office or home?', ['Office', 'Home'], 'Office or home'),
];

/**
 * Each round gets one slider and one multiple choice. The final gets two sliders, which make ties rare.
 * The host's own questions come first, then ones this room hasn't seen, spread over as many topics as possible.
 */
export function drawQuestions(rounds: number, rng: Rng, seen: Set<string>, own: Question[] = []) {
  const used = new Map<Topic, number>();
  const pool = (kind: Question['kind'], need: number) => {
    const all = QUESTIONS.filter((q) => q.kind === kind);
    if (all.filter((q) => !seen.has(q.id)).length < need) for (const q of all) seen.delete(q.id); // played them all, so start over
    return shuffle(all.filter((q) => !seen.has(q.id)), rng);
  };
  const pools = { scale: pool('scale', rounds + 2), choice: pool('choice', rounds + 1) };
  const take = (kind: Question['kind']) => {
    const list = pools[kind];
    const least = Math.min(...list.map((q) => used.get(q.topic) ?? 0));
    const [q] = list.splice(list.findIndex((x) => (used.get(x.topic) ?? 0) === least), 1);
    used.set(q.topic, (used.get(q.topic) ?? 0) + 1);
    seen.add(q.id);
    return q;
  };
  const mine = [...own];
  const main = Array.from({ length: rounds }, () => [take('scale'), mine.shift() ?? take('choice')]).flat();
  return { main, final: [take('scale'), take('choice'), take('scale')] };
}
