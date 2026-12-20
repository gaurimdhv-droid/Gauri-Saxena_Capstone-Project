/**
 * Hardcoded message library — used whenever the AI can't write a message (no GROQ_API_KEY, Groq
 * rate-limited or down, a bad response, a network error), so a reminder or thank-you ALWAYS goes
 * out and the user never sees an AI error instead of a message.
 *
 * 300 messages in total:
 *   - 8 escalation-ladder stages (skills/escalationSkill.ts) × 2 time buckets × 15 = 240
 *   - formal contacts (professor/boss/client — skills/formalitySkill.ts): polite + firm, × 2 time buckets × 8 = 32
 *   - thank-yous: paid quickly 10, paid after being chased 10, formal 8 = 28
 *
 * Which message is picked depends on how many reminders have already been sent for this debt (the
 * ladder stage) and how long it's been since the expense ("recent" under a week, "overdue" after).
 * Overdue templates mention the time ({days}); recent ones never do.
 *
 * Same hard rules as the AI prompts in ./types.ts: no em/en dashes, no corporate phrasing, and even
 * the angry and unhinged stages never threaten, insult or harass.
 *
 * Placeholders: {name} {amount} {what} {days}
 */

import type { ReminderContext, Tone } from "./types.js";

type TimeBucket = "recent" | "overdue";
type Bucketed = Record<TimeBucket, string[]>;

type LadderStage =
  | "casual1"
  | "casual2"
  | "passive"
  | "annoyed"
  | "slightlyAngry"
  | "angry"
  | "veryAngry"
  | "unhinged";

const LADDER_MESSAGES: Record<LadderStage, Bucketed> = {
  casual1: {
    recent: [
      "hey {name}! whenever you get a sec, it's {amount} for {what} 🙂",
      "{name}! just sending the {amount} for {what} your way, no rush",
      "hii, so {what} came to {amount} for you. send whenever",
      "yo {name}, {amount} for {what} when you get a chance",
      "hey! dropping this here before I forget: {amount} for {what}",
      "{name} that was so worth it. your share for {what} is {amount} btw",
      "quick one, {amount} for {what} whenever you're free",
      "hey {name}, could you send over the {amount} for {what}? thanks!",
      "heyy, your bit for {what} is {amount}. no stress",
      "{name}!! {amount} for {what}, whenever works",
      "hey, just tallied it up. it's {amount} for {what}",
      "sorry to be that person but {amount} for {what} 🙏",
      "hi {name}, {amount} for {what} when you get a minute",
      "lol I'm doing the boring money thing. {amount} for {what}",
      "hey {name}, tiny reminder: {amount} for {what}",
    ],
    overdue: [
      "hey {name}, totally forgot to ask! {amount} for {what} from {days} ago",
      "{name}! realised I never asked, it's {amount} for {what} from {days} back",
      "hey, bit late on this from my side but {amount} for {what} 🙂 it's been {days}",
      "so {what} was {days} ago already?? anyway your share's {amount}",
      "hi {name}, catching up on old stuff. {amount} for {what} whenever you can",
      "oops I sat on this for {days}. {amount} for {what} when you're free",
      "hey! remember {what}, {days} ago? your bit was {amount}",
      "{name} just going through my expenses, {amount} for {what} from {days} ago is still open",
      "hey, {amount} for {what} from {days} back, whenever works",
      "can't believe it's been {days} since {what}. {amount} when you get a sec",
      "yo {name}, {what} from {days} ago, it's {amount} for you",
      "hey {name}, finally getting round to this after {days}. {amount} for {what}",
      "just remembered {what}! that was {days} ago. {amount} whenever you can 🙂",
      "hi! small thing from {days} back: {amount} for {what}",
      "hey {name}, {amount} for {what} still pending from {days} ago, no rush though",
    ],
  },
  casual2: {
    recent: [
      "hey again {name}! just bumping the {amount} for {what}",
      "{name} bumping this up 🙂 {amount} for {what}",
      "hey, not sure if you saw my last one. {amount} for {what}",
      "hi again! {amount} for {what} whenever you get a moment",
      "gentle nudge, {amount} for {what} 👀",
      "{name}! round two on the {amount} for {what} lol",
      "hey, just checking you got my earlier message about the {amount} for {what}",
      "yo, {amount} for {what}, in case it slipped through",
      "hi {name}, following up on the {amount} for {what}",
      "hey hey, the {what} money is still floating around. {amount} 🙂",
      "{name}, me again. {amount} for {what} when you can",
      "bumping this before it gets buried: {amount} for {what}",
      "hey, any chance you could send the {amount} for {what} today?",
      "hi! the {amount} for {what} is still open on my side",
      "small reminder number two, {amount} for {what} 🙏",
    ],
    overdue: [
      "hey again {name}, the {amount} for {what} has been {days} now",
      "{name}! bumping the {amount} for {what}, it's been {days}",
      "hi, just following up on {what}. {amount}, {days} and counting lol",
      "hey, {days} since {what} so thought I'd nudge again. {amount}",
      "me again! {amount} for {what}, been about {days}",
      "hey {name}, still waiting on the {amount} for {what} from {days} ago",
      "yo, it's been {days}. {amount} for {what} whenever 🙂",
      "hi {name}, second ping on the {amount}. {what} was {days} ago",
      "hey, it's been {days}, don't want this to drag on forever lol. {amount} for {what}",
      "{name}, {amount} for {what} is still sitting there after {days}",
      "bumping again, {amount} for {what}. it's been {days}",
      "hey! {days} later and the {what} money's still open, {amount}",
      "hi again, could you sort the {amount} for {what}? it's been {days}",
      "nudge nudge, {amount} for {what}, {days} ago 👀",
      "hey {name}, just making sure the {amount} for {what} didn't get lost, it's been {days}",
    ],
  },
  passive: {
    recent: [
      "no worries at all {name}!! just checking on the {amount} for {what} again :)",
      "hey! as I mentioned, it's {amount} for {what} 🙂",
      "totally fine if you're busy!! just {amount} for {what}, whenever suits you :)",
      "hi {name}! just floating the {amount} for {what} back up to the top :)",
      "not to be annoying but also, {amount} for {what} :)",
      "hey!! hope you're well. still {amount} for {what} though :)",
      "just checking my messages are actually sending lol. {amount} for {what}",
      "I'm sure you've just been super busy!! {amount} for {what} 🙂",
      "per my last message, {amount} for {what} :)",
      "so happy to keep reminding you!! {amount} for {what} :)",
      "hey {name}, I know you've definitely seen these. {amount} for {what} :)",
      "it's fine, I love sending this message. {amount} for {what} 🙂",
      "no pressure!! (some pressure) {amount} for {what}",
      "hi again!! the {amount} for {what} isn't going to send itself :)",
      "just a friendly, totally relaxed reminder. {amount}. for {what}. :)",
    ],
    overdue: [
      "no worries!! it's only been {days} :) {amount} for {what}",
      "hey {name}! just a casual {days} later check in on the {amount} for {what} :)",
      "totally get it, {days} is a really short time :) {amount} for {what}",
      "hope the last {days} have been great!! still {amount} for {what} though :)",
      "as I've mentioned a few times over the last {days}, {amount} for {what} :)",
      "not counting or anything but it's been {days} :) {amount} for {what}",
      "{name}! {what} feels like ages ago. oh wait, it was, {days} :) {amount}",
      "so fun that {what} is still a topic {days} later!! {amount} :)",
      "no rush, clearly :) {amount} for {what}, {days} ago",
      "hi! the {amount} for {what} just turned {days} old 🎉",
      "hey, I'm sure {days} just flew by for you :) {amount} for {what}",
      "just checking in again after {days}, totally chill about it :) {amount} for {what}",
      "love that we're still doing this after {days} :) {amount} for {what}",
      "hey {name}, gentle reminder number whatever. {amount} for {what}, {days} later :)",
      "it's been {days} but who's counting :) me. I'm counting. {amount} for {what}",
    ],
  },
  annoyed: {
    recent: [
      "{name}, this is getting a bit repetitive. {amount} for {what}",
      "ok I've asked a few times now. {amount} for {what} please",
      "honestly kind of tired of chasing this. {amount} for {what}",
      "hey, can we just get the {amount} for {what} sorted? I keep having to ask",
      "{name}. {amount}. {what}. you know the drill by now",
      "I really didn't think I'd need this many reminders for {amount}",
      "can you just send the {amount} please, I'm running out of ways to ask",
      "hey, still no {amount} for {what}? come on",
      "starting to feel like a bill collector here. {amount} for {what} please",
      "ok {name}, how many reminders does {amount} take?",
      "sighs. {amount} for {what}",
      "this is me asking again, a bit less patiently. {amount} for {what}",
      "{name} I've reminded you multiple times. please just send the {amount}",
      "my patience for the {what} money is getting thin. {amount}",
      "hey, I'd really like to stop sending these. {amount} for {what}",
    ],
    overdue: [
      "{name}, it's been {days}. {amount} for {what}, please",
      "ok it's been {days} and I've asked a bunch of times. {amount} for {what}",
      "{days} for {amount}? really?",
      "I'm a bit tired of asking about {what} after {days}. {amount} please",
      "hey, {days} is a long time for {amount}. can you sort it",
      "honestly {name}, {days} later and still nothing. {amount} for {what}",
      "this has dragged on for {days}. {amount} for {what}",
      "{name}, I've lost count of the reminders. {amount}, {days} later",
      "can we wrap up the {what} thing? it's been {days}. {amount}",
      "it's been {days}, I shouldn't still be asking for {amount}",
      "{amount} for {what}. {days}. I'm running low on patience here",
      "ok I'm genuinely a bit annoyed now. {days} for {amount}",
      "hey, it's already been {days}. I'd like the {amount} for {what} this week please",
      "{name}, {days}. {amount} for {what}. please",
      "{what} was {days} ago and I'm still chasing {amount}. not great",
    ],
  },
  slightlyAngry: {
    recent: [
      "{name}, I need the {amount} for {what} today.",
      "please send the {amount} for {what} today. I've asked enough.",
      "ok I'm actually irritated now. {amount}, today please.",
      "{amount} for {what}. today, {name}.",
      "not joking anymore. send the {amount} for {what}.",
      "I shouldn't have to keep asking. {amount} please, today.",
      "{name}, sort the {amount} for {what} out today please.",
      "this is getting really frustrating. {amount} for {what}.",
      "I'm done being chill about this. {amount} today.",
      "please just pay the {amount} for {what}. it's not complicated.",
      "{name}. {amount}. today.",
      "I need this settled today. {amount} for {what}.",
      "honestly irritated at this point. send the {amount}.",
      "I've been patient. {amount} for {what} today please.",
      "{amount} for {what}, today. no more reminders after this would be nice.",
    ],
    overdue: [
      "{name}, it's been {days}. I need the {amount} for {what} today.",
      "{days} is too long. send the {amount} today.",
      "I'm actually irritated now. {days} for {amount}. today please.",
      "{amount} for {what}, {days} later. sort it today.",
      "not ok that this has taken {days}. {amount} today.",
      "{name}, {days}. {amount}. today.",
      "I've waited {days}. please send the {amount} for {what} today.",
      "this has gone on for {days}. I want the {amount} settled today.",
      "seriously, {days} for {what}? {amount} today.",
      "I'm done waiting. it's been {days}. {amount}.",
      "{amount} for {what}. {days} later. today please.",
      "{name}, {days} is ridiculous for {amount}. today.",
      "getting really frustrated after {days}. {amount} for {what} now please.",
      "please don't let this go past {days}. {amount} today.",
      "{days} of reminders. pay the {amount} for {what} today.",
    ],
  },
  angry: {
    recent: [
      "{name}, pay the {amount}. I'm out of patience.",
      "I'm genuinely angry about this. {amount} for {what}. now.",
      "send the {amount}. I'm not asking nicely anymore.",
      "this is ridiculous. {amount} for {what}. pay it.",
      "{amount} for {what}. stop ignoring this.",
      "I'm really annoyed, {name}. pay the {amount}.",
      "enough. {amount} now.",
      "I've asked over and over. pay the {amount} for {what}.",
      "{name}, stop dodging this. {amount}.",
      "not funny anymore. {amount} for {what}, now.",
      "I'm angry and I'm done waiting. {amount}.",
      "pay me the {amount} for {what}. today. seriously.",
      "why is this so hard. {amount}. send it.",
      "{name}. you know you owe {amount} for {what}. pay it.",
      "this is the last thing I want to be texting about. pay the {amount}.",
    ],
    overdue: [
      "{name}, {days}. pay the {amount}.",
      "{days} and nothing. I'm angry. {amount} now.",
      "it's been {days}. stop ignoring me and pay the {amount}.",
      "{amount} for {what}. {days} later. pay it.",
      "I'm out of patience after {days}. {amount}.",
      "{days} of silence. {amount} for {what} now.",
      "this is ridiculous, {days} for {amount}. pay it.",
      "{name}, {what} was {days} ago. pay the {amount}.",
      "enough. {days}. {amount}.",
      "I'm genuinely angry. {days} for {amount}. send it.",
      "stop dodging. it's been {days}. {amount}.",
      "{days}, {name}. pay what you owe. {amount}.",
      "not asking nicely after {days}. {amount} now.",
      "you've had {days}. pay the {amount} for {what}.",
      "{amount} for {what}. {days}. I'm done.",
    ],
  },
  veryAngry: {
    recent: [
      "{amount}. NOW.",
      "{name}. PAY. THE. {amount}.",
      "I am SO done. {amount} for {what}. today.",
      "completely out of patience. {amount}. now.",
      "no more nice messages. {amount}.",
      "{amount} for {what}. I'm furious. pay it.",
      "I can't believe I'm still asking. {amount}. NOW.",
      "PAY THE {amount}, {name}.",
      "done. asking. nicely. {amount}.",
      "this is beyond ridiculous. {amount} for {what} now.",
      "{name}, I am absolutely fed up. {amount}.",
      "{amount}. no excuses. no delays. now.",
      "I'm livid about {what}. {amount}. pay it.",
      "seriously {name}. {amount}. NOW.",
      "last nerve. gone. {amount}.",
    ],
    overdue: [
      "{days}. {amount}. NOW.",
      "{name}, {days}!!! pay the {amount}.",
      "I've waited {days}. I'm DONE. {amount}.",
      "{days} for {amount}?? NOW.",
      "absolutely fed up after {days}. {amount} for {what}.",
      "{amount} for {what}. {days} later. PAY IT.",
      "{days} of this. I'm furious. {amount} now.",
      "no more waiting. {days} is enough. {amount}.",
      "{name}. {days}. {amount}. NOW.",
      "I am beyond done after {days}. pay the {amount}.",
      "{what}. {days} ago. {amount}. NOW.",
      "{days}!!! {amount}!!! today!!!",
      "completely out of patience, {days} in. {amount}.",
      "{days} and I'm livid. pay the {amount} for {what}.",
      "this ends today. {days}. {amount}.",
    ],
  },
  unhinged: {
    recent: [
      "{name}. the {what} visited me in a dream last night. it whispered '{amount}'. I woke up crying.",
      "I have started talking to my wallet. it asks about you. it asks about the {amount}.",
      "the {amount} you owe me for {what} has developed a personality. it's lonely. it wants to come home.",
      "I lit a candle for the {amount}. I'm wearing a robe now. this is who I am.",
      "breaking news: local person still waiting on {amount} for {what}. sources say they have started narrating their own life.",
      "I've drawn a map of where the {amount} might be. it's just a picture of you. it's always been you.",
      "every night at 3am I hear the {what} calling for its {amount}. I'm calm. I'm so calm.",
      "I've named a houseplant '{amount}'. it's wilting. it knows.",
      "the council of my stuffed animals has met about {what}. they have voted. the vote was '{amount}'.",
      "I'm writing an opera about {what}. act three is just me singing '{amount}' for forty minutes.",
      "hello {name}, this is your conscience. send {amount} to the person who keeps texting you. bye.",
      "I asked the magic 8 ball if you'd pay the {amount}. it said 'ask again later'. I've asked 400 times.",
      "the {what} receipt has started glowing. I think it's ascending. it wants {amount} before it leaves this plane.",
      "I am at peace. I am a calm lake. there is a small duck on the lake. the duck says {amount}.",
      "I've trained a pigeon to deliver this message. if you're reading it, the pigeon succeeded. now the {amount} please.",
    ],
    overdue: [
      "it has been {days}. the {what} has grown legs. it walks the halls at night asking for {amount}.",
      "{days} in. I've started keeping a diary. every entry just says '{amount}'.",
      "I carved '{amount}' into a potato {days} ago. the potato has sprouted. even the potato is moving on. are you?",
      "{days} have passed. I'm a legend in my building now. they call me the one who waits for {amount}.",
      "the {amount} has been gone {days}. I made it a little memorial. there's a candle. there are flowers. there's you, in the background, not paying.",
      "{days}. I now communicate exclusively in interpretive dance. this one means {amount}.",
      "scientists have been studying the {amount} you owe me for {days}. it's the longest recorded journey of any money ever.",
      "it's been {days}, so the {what} has started a podcast about it. episode one: where is the {amount}.",
      "{days} ago I was a normal person. now I have a spreadsheet called 'the {amount} saga'. look what you did.",
      "I wrote '{amount}' on a balloon and let it go {days} ago. it came back. even the balloon wants this settled.",
      "the {what} sends its regards from {days} in the past. it says 'bro the {amount}'.",
      "after {days} I've accepted the {amount} as a spiritual concept. but I'd also accept it on UPI.",
      "{days} of waiting has unlocked a new form. I am now the {amount} goblin. the goblin is polite but persistent.",
      "my horoscope today said 'someone owes you {amount}'. the stars have been saying it for {days}. listen to the stars.",
      "it's been {days}. I've started leaving a chair empty at dinner for the {amount}. the chair is getting dusty.",
    ],
  },
};

type FormalStage = "formalPolite" | "formalFirm";

const FORMAL_MESSAGES: Record<FormalStage, Bucketed> = {
  formalPolite: {
    recent: [
      "Hi {name}, hope you're doing well. Just a gentle reminder about the {amount} for {what}, whenever convenient.",
      "Hello {name}, a quick note about the {amount} for {what}. No rush, thank you!",
      "Hi {name}, sharing a small reminder for {amount} towards {what}. Thanks so much.",
      "Hope you're well, {name}. Whenever you get a moment, the {amount} for {what} is pending.",
      "Hi {name}, just following up on {amount} for {what}. Thank you!",
      "Hello {name}, a polite reminder about {amount} for {what} when it suits you. Thanks!",
      "Hi {name}, I wanted to mention the {amount} for {what}. Thank you for sorting it when you can.",
      "Good day {name}, a gentle note about the {amount} for {what}. Many thanks.",
    ],
    overdue: [
      "Hi {name}, hope all is well. A gentle reminder about the {amount} for {what} from {days} ago.",
      "Hello {name}, just following up on the {amount} for {what}. It's been about {days}. Thank you!",
      "Hi {name}, a small reminder that {amount} for {what} is still pending from {days} back.",
      "Hope you're well, {name}. Whenever possible, the {amount} for {what} from {days} ago is still open.",
      "Hi {name}, I wanted to gently bring up the {amount} for {what}, it's been {days}. Thanks!",
      "Hello {name}, a polite follow up on the {amount} for {what} from {days} ago. Thank you.",
      "Hi {name}, just a note that the {amount} for {what} is still open after {days}. Thank you for your help.",
      "Good day {name}, following up on the {amount} for {what}, about {days} now. Many thanks.",
    ],
  },
  formalFirm: {
    recent: [
      "Hi {name}, I'd really appreciate it if the {amount} for {what} could be settled soon. Thank you.",
      "Hello {name}, following up again on the {amount} for {what}. Could you please send it this week?",
      "Hi {name}, I've mentioned the {amount} for {what} a few times now. Please let me know when you can send it.",
      "Hi {name}, a firmer reminder about the {amount} for {what}. I'd be grateful if it's sorted soon.",
      "Hello {name}, could we please close out the {amount} for {what}? Thank you.",
      "Hi {name}, I'd like to settle the {amount} for {what} soon. Please send it today or tomorrow if you can.",
      "Hi {name}, just following up once more on the {amount} for {what}. I'd appreciate it being taken care of.",
      "Hello {name}, I'd be grateful if you could send the {amount} for {what} soon. Thanks for understanding.",
    ],
    overdue: [
      "Hi {name}, the {amount} for {what} has been pending for {days} now. I'd appreciate it being settled this week.",
      "Hello {name}, following up again, it's been {days} since {what}. Could you please send the {amount}?",
      "Hi {name}, I've reminded you a few times over {days}. Please let me know when the {amount} can be sent.",
      "Hi {name}, it's been {days}, so I'd be grateful if the {amount} for {what} could be sorted soon.",
      "Hello {name}, could we please settle the {amount} for {what}? It has been {days}. Thank you.",
      "Hi {name}, a firmer follow up on the {amount} for {what} from {days} ago. I'd appreciate it soon.",
      "Hi {name}, after {days} I'd really like to close out the {amount} for {what}. Thank you.",
      "Hello {name}, the {amount} for {what} is still open after {days}. Please send it when you can this week.",
    ],
  },
};

const THANK_YOU_MESSAGES = {
  /** Paid before needing more than one reminder. */
  quick: [
    "got it, thank you {name}! 🙏",
    "thanks so much for {what}!",
    "received! you're the best",
    "ty {name}!! all sorted",
    "got it, thanks! that was quick",
    "thank youuu 🙂",
    "all settled, thanks {name}!",
    "received, thank you! {what} was fun",
    "perfect, got it. thanks!",
    "thanks {name}, appreciate it!",
  ],
  /** Paid after being chased a few times, or once things got heated: playful relief, never still annoyed. */
  chased: [
    "finallyyy 😭 thank you {name}!",
    "got it!! thank you, we can be friends again lol",
    "it's here!! thanks {name} 🙏",
    "thank you!! retiring my reminder era now",
    "received! peace has been restored. thanks!",
    "got it, thank you! no more messages from me, promise",
    "yay thank you!! {what} is officially closed",
    "thanks {name}! I'll stop haunting you now lol",
    "finally settled, thank you!! 🙌",
    "got it! thanks, honestly relieved lol",
  ],
  formal: [
    "Received, thank you {name}!",
    "Thank you so much, {name}. All settled.",
    "Got it, many thanks!",
    "Thank you {name}, much appreciated.",
    "Received with thanks. Hope you're well!",
    "Thanks a lot, {name}. All sorted now.",
    "Thank you for sending it, {name}!",
    "All received, thank you very much.",
  ],
};

/** Total number of hardcoded messages — 300. */
export const FALLBACK_MESSAGE_COUNT =
  Object.values(LADDER_MESSAGES).reduce((n, b) => n + b.recent.length + b.overdue.length, 0) +
  Object.values(FORMAL_MESSAGES).reduce((n, b) => n + b.recent.length + b.overdue.length, 0) +
  Object.values(THANK_YOU_MESSAGES).reduce((n, list) => n + list.length, 0);

/** Under a week reads as "recent"; a week or more gets the messages that mention how long it's been. */
const OVERDUE_AFTER_DAYS = 7;

function timeBucket(daysOutstanding: number): TimeBucket {
  return daysOutstanding >= OVERDUE_AFTER_DAYS ? "overdue" : "recent";
}

function formatAmount(amount: number, currency: string): string {
  const symbol = !currency || currency.toUpperCase() === "INR" ? "₹" : `${currency.toUpperCase()} `;
  return `${symbol}${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatDays(days: number): string {
  if (days >= 60) return `${Math.round(days / 30)} months`;
  if (days >= 14) return `${Math.round(days / 7)} weeks`;
  return days === 1 ? "1 day" : `${days} days`;
}

function render(template: string, context: ReminderContext): string {
  const values: Record<string, string> = {
    name: context.person.name.trim(),
    amount: formatAmount(context.debt.amount, context.debt.currency),
    what: context.debt.reason?.trim() || "the shared expense",
    days: formatDays(Math.max(0, Math.round(context.history.daysOutstanding))),
  };
  return template.replace(/\{(name|amount|what|days)\}/g, (_, key: string) => values[key]);
}

/** Picks one template at random, skipping whatever was sent last so a follow-up never repeats it. */
function pick(templates: string[], context: ReminderContext, previousMessage?: string): string {
  const rendered = templates.map((t) => render(t, context));
  const fresh = rendered.filter((m) => m.trim() !== previousMessage?.trim());
  const pool = fresh.length > 0 ? fresh : rendered;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** The ladder stage for a tone — "Casual" splits into the first nudge vs the second, more pointed one. */
function ladderStageFor(tone: Tone, remindersForThisDebt: number): LadderStage {
  switch (tone) {
    case "Casual":
    case "Funny":
      return remindersForThisDebt === 0 ? "casual1" : "casual2";
    case "Passive-Aggressive":
      return "passive";
    case "Annoyed":
      return "annoyed";
    case "Slightly Angry":
      return "slightlyAngry";
    case "Angry":
      return "angry";
    case "Very Angry":
      return "veryAngry";
    case "Unhinged":
      return "unhinged";
  }
}

/**
 * A ready-to-send reminder from the library. `tone` is the ladder step that was due (from
 * skills/escalationSkill.ts, or a tone the caller forced); formal contacts always get the formal
 * set, polite for the first two reminders and firm after that, mirroring the ladder's formal cap.
 */
export function fallbackReminder(params: {
  context: ReminderContext;
  tone: Tone;
  previousMessage?: string;
}): { message: string; tone: Tone } {
  const { context, previousMessage } = params;
  const sent = context.history.remindersForThisDebt;
  const bucket = timeBucket(context.history.daysOutstanding);

  if (context.person.formalityLocked) {
    const tone: Tone = sent < 2 ? "Casual" : "Annoyed";
    const stage: FormalStage = tone === "Casual" ? "formalPolite" : "formalFirm";
    return { message: pick(FORMAL_MESSAGES[stage][bucket], context, previousMessage), tone };
  }

  const stage = ladderStageFor(params.tone, sent);
  return { message: pick(LADDER_MESSAGES[stage][bucket], context, previousMessage), tone: params.tone };
}

/** A ready-to-send thank-you from the library, matched to how the debt went. */
export function fallbackThankYou(context: ReminderContext): string {
  if (context.person.formalityLocked) return pick(THANK_YOU_MESSAGES.formal, context);
  const wasChased =
    context.history.remindersForThisDebt >= 2 ||
    ["Passive-Aggressive", "Annoyed", "Slightly Angry", "Angry", "Very Angry", "Unhinged"].includes(
      context.history.lastToneForThisDebt ?? ""
    );
  return pick(wasChased ? THANK_YOU_MESSAGES.chased : THANK_YOU_MESSAGES.quick, context);
}
