/**
 * Content for the Lobby window (src/pages/lobby.astro).
 *
 * Book covers come from the Open Library Covers API
 * (https://openlibrary.org/dev/docs/api/covers). Covers looked up by cover id
 * aren't rate-limited; ISBN lookups are, but only per visitor, and a handful
 * per page is well within it.
 */

export type Book = {
  title: string;
  author: string;
  cover: string;
  description: string;
};

export type Find = {
  title: string;
  url: string;
  /** e.g. "Article", "Video", "Talk". */
  kind: string;
  /** One line on why it's worth your time. */
  note?: string;
};

const byId = (id: number) => `https://covers.openlibrary.org/b/id/${id}-L.jpg`;
const byIsbn = (isbn: string) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;

export const books: Book[] = [
  {
    title: "Intentional Living",
    author: "John C. Maxwell",
    cover: byId(11384936),
    description:
      "Maxwell argues that a life of significance comes from intentionally adding value to other people, not from success alone. He shares stories from his own life and from people who chose to make a difference, and shows how small, deliberate acts add up to a life that matters.",
  },
  {
    title: "The Holy Bible",
    author: "Ancient writers",
    cover: byId(15184959),
    description:
      "A library of sixty-six books written over many centuries, from the law and the prophets to the gospels and the letters of the early church. History, poetry and wisdom that have shaped faith, and the world, for thousands of years.",
  },
  {
    title: "Creative Selection",
    author: "Ken Kocienda",
    cover: byIsbn("9781250194466"),
    description:
      "A former Apple software engineer takes you inside the demos, decisions and taste behind Safari and the iPhone keyboard. He shows how Apple built products through a cycle of creative selection: make a demo, get feedback, refine, repeat.",
  },
  {
    title: "Build: An Unorthodox Guide to Making Things Worth Making",
    author: "Tony Fadell",
    cover: byId(12742378),
    description:
      "The man behind the iPod and the co-founder of Nest shares hard-won advice on careers, building products, leading teams and starting companies. Practical, opinionated, and full of stories from the trenches.",
  },
  {
    title: "Hooked: How to Build Habit-Forming Products",
    author: "Nir Eyal",
    cover: byIsbn("9781591847786"),
    description:
      "Introduces the Hook Model, a four-step cycle of trigger, action, variable reward and investment, to explain how products become part of our daily routines, and how to design ones people come back to.",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    cover: byIsbn("9780735211292"),
    description:
      "Shows how tiny changes compound into remarkable results. Clear's framework for making good habits obvious, attractive, easy and satisfying, and for breaking bad ones, is one of the most practical guides to getting better a little every day.",
  },
  {
    title: "Sapiens: A Brief History of Humankind",
    author: "Yuval Noah Harari",
    cover: byIsbn("9780062316097"),
    description:
      "Traces the story of our species from the Cognitive Revolution through the Agricultural and Scientific Revolutions, asking how shared stories like money, nations and religions let humans cooperate in vast numbers.",
  },
];

/** Articles, videos and inspiration worth sharing. Newest first. */
export const finds: Find[] = [];

/** YouTube video ids for the embeds. */
// Lofi Girl's "lofi hip hop radio" 24/7 live stream. Lofi Girl restarts the
// stream every so often under a new id; if the player says the video is
// unavailable, take the new id from https://www.youtube.com/@LofiGirl/streams.
export const LOFI_VIDEO = "rFZHOHl-L8A";
export const WISDOM_VIDEO = "dQw4w9WgXcQ";
