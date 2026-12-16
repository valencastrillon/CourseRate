export type PitchPrompt = {
  id: number;
  category: string;
  title: string;
  prompt: string;
  tip: string;
};

export const PITCH_PROMPTS: PitchPrompt[] = [
  {
    id: 1,
    category: "Core loop",
    title: "Beautifully useless",
    prompt: "Pitch a game where the player's greatest strength is also their biggest weakness.",
    tip: "Show us the moment that trade-off becomes fun.",
  },
  {
    id: 2,
    category: "World",
    title: "Tiny world, big problem",
    prompt: "Your entire game happens in one room. Make us want to stay there for hours.",
    tip: "Name the room, the problem, and what changes each time.",
  },
  {
    id: 3,
    category: "Mechanic",
    title: "One-button wonder",
    prompt: "Pitch a game with only one input that still creates surprising, meaningful decisions.",
    tip: "Focus on what that one button means in different moments.",
  },
  {
    id: 4,
    category: "Twist",
    title: "The helpful villain",
    prompt: "The antagonist genuinely believes they are helping. Convince us they might be right.",
    tip: "Give the villain one argument the player cannot easily dismiss.",
  },
  {
    id: 5,
    category: "Player fantasy",
    title: "Glorious failure",
    prompt:
      "Make losing the most entertaining part of your game without making winning feel pointless.",
    tip: "Describe the failure players will immediately share with a friend.",
  },
  {
    id: 6,
    category: "Social",
    title: "Trust issues",
    prompt:
      "Pitch a cooperative game where players must share information, but cannot say everything.",
    tip: "Explain the rule that turns communication into gameplay.",
  },
  {
    id: 7,
    category: "Genre mashup",
    title: "Unexpected pair",
    prompt: "Combine a rhythm game with a city builder and make the connection feel inevitable.",
    tip: "Build one system where the beat shapes the city.",
  },
  {
    id: 8,
    category: "Emotion",
    title: "A quiet triumph",
    prompt:
      "Pitch a game about kindness where the smallest action can have the largest consequence.",
    tip: "Avoid scale and spectacle; make one gentle moment matter.",
  },
  {
    id: 9,
    category: "Rules",
    title: "Time takes a side",
    prompt: "Time is not a countdown or a resource. It is a character with its own agenda.",
    tip: "Tell us what time wants and how the player negotiates with it.",
  },
  {
    id: 10,
    category: "Replayability",
    title: "Same start, new story",
    prompt:
      "Every run begins with the same sentence. Pitch the game that makes every ending different.",
    tip: "Reveal the opening sentence and two wildly different outcomes.",
  },
  {
    id: 11,
    category: "Art direction",
    title: "Playable postcard",
    prompt: "Turn a forgotten holiday snapshot into a game world with one strange visual rule.",
    tip: "Describe the image first, then the rule that brings it to life.",
  },
  {
    id: 12,
    category: "Wild card",
    title: "The last save file",
    prompt:
      "Pitch a game that begins after the final boss has already been defeated by someone else.",
    tip: "Make the aftermath more compelling than the battle we missed.",
  },
];
