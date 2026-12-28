import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacy',
  lead: 'This site does not follow you. I count visits, not people, and here is the little that happens to your data, with no small print.',
  sections: {
    nothing: {
      title: 'What there is not',
      text: 'No cookies, no adverts and no social buttons that watch you. The type, the drawings and the map come from this same server. The only thing from somebody else is the counter of visits, and it is right below.',
    },
    visits: {
      title: 'How I count visits',
      text: 'I want to know whether anybody reads this. Cloudflare counts it, as it is already in front of the site: which pages are opened, from which country, on what kind of device and which other site people come from. It uses no cookies, keeps nothing in your browser and does not store your internet address. I see numbers, not you. If your blocker stops it, the site works just the same.',
    },
    device: {
      title: 'What stays on your device',
      text: 'Five notes, so that I do not ask you the same thing twice: whether you prefer the site light or dark, whether the map has its sound on or off, whether you have already seen the map being built, whether I have already offered you the guided tour, and what you discover on it. Your browser keeps them, they never reach me, and they go away when you clear the data of the site.',
    },
    jen: {
      title: 'What you write to Jen',
      text: 'Your question, the last ones of the conversation and the page you are on travel to the server so that she can answer. When Jen thinks with an artificial intelligence model, they also go through the company that offers it. Nothing is kept here: the conversation lives in your tab and is forgotten with it. Even so, tell her no secrets.',
    },
    limits: {
      title: 'So that nobody abuses it',
      text: 'Jen answers a number of questions a day for each person, and to count them she has to know whether it is you again. Your internet address becomes a key that changes every day and cannot be turned back. The key and the time are written down, never the address or the question, and the next day they are deleted.',
    },
    network: {
      title: 'Where it passes through',
      text: 'To bring you a page somebody has to know where to send it. Here there are two: Cloudflare, which goes in front and stops attacks, and the server where the site lives, which does not write down who comes in.',
    },
    contact: {
      title: 'Who answers',
      text: 'I do, Borja Paz Rodríguez. As I keep nothing with your name on it, there is little to show you or to delete, but if you have a question, ask me on LinkedIn, GitHub or X. And if my answer does not convince you, there is the Spanish Data Protection Agency.',
    },
  },
};
