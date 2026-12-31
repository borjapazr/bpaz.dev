import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacy',
  lead: 'This site does not follow you. I count visits, not people, and here is everything that happens with your data, which is little, told with no small print.',
  sections: {
    nothing: {
      title: 'What there is not',
      text: [
        'No cookies, no adverts, no social buttons that watch you and no windows asking for your permission, because there is nothing to ask it for. There is no sign-up either: you could not give me your email if you wanted to.',
        'The type, the drawings, the sounds and the map come from this same server. The only thing from somebody else is the counter of visits, and it is right below.',
      ],
    },
    visits: {
      title: 'How I count visits',
      text: [
        'I want to know whether anybody reads this. Cloudflare counts it, as it is already in front of the site: which pages are opened, from which country, on what kind of device and which other site people come from.',
        'It uses no cookies, keeps nothing in your browser and does not store your internet address. I see numbers, not you: I know that an article has been opened thirty times, but not by whom. If your blocker stops it, the site works just the same and does not complain.',
      ],
    },
    device: {
      title: 'What stays on your device',
      text: [
        'Six notes, so that I do not ask you the same thing twice: whether you prefer the site light or dark, whether the map has its sound on or off, whether you have already seen it being built, whether I have already offered you the guided tour, what you discover on it, and whether the map has been too much for your device, to open a lighter one. And two more that last as long as the tab: where you were on each page, and whether the map was open.',
        'Your browser keeps them and they never reach me. They go away when you clear the data of the site, and if it does not let you keep them, nothing happens: the site forgets you, and that is all.',
      ],
    },
    jen: {
      title: 'What you write to Jen',
      text: [
        'Your question, the last ones of the conversation and the page you are on travel to the server so that she can answer. None of that is kept here: the conversation lives in your tab and is forgotten with it.',
        'When Jen thinks with an artificial intelligence model, your question also goes through the company that offers it, which has its own rules. It does not carry your name or your address, only what you have written. So tell no secrets, to her or to any other.',
        'Simple orders, such as "take me to Vigo" or "make it night", she understands without leaving your browser. Those do not travel anywhere.',
      ],
    },
    agents: {
      title: 'If you come with your assistant',
      text: [
        'You can come in here with an assistant of your own, and the rules are the same as for a person: what it asks is not kept, and it counts for the same limits.',
        'What that assistant does afterwards with what it has read does not depend on me, but on whoever offers it to you.',
      ],
    },
    limits: {
      title: 'So that nobody abuses it',
      text: [
        'Jen answers a number of questions a day for each person, and to count them she has to know whether it is you again. Your internet address becomes a key that changes every day and cannot be turned back. The key, the time and what it cost to answer you are written down, never the address or the question, and the next day they are deleted.',
        'How many times each one knocks at the door in a minute is counted too, so that nobody leaves it blocked. That is not even written: it lives in memory and is forgotten when the minute ends.',
      ],
    },
    network: {
      title: 'Where it passes through',
      text: [
        'To bring you a page somebody has to know where to send it. Here there are two: Cloudflare, which goes in front and stops attacks, and the server where the site lives, which does not write down who comes in.',
        'Everything is encrypted on its way. And if something fails, the server writes what has failed, and not to whom.',
        'The server asks Open-Meteo what the weather of the map is like a few times a day, and the answer is good for everybody. That question only says where Santiago is: it does not even tell that you have come.',
      ],
    },
    links: {
      title: 'When you leave here',
      text: [
        'The articles link to many pages of other people. When you press you go to their house, with their rules, and I get nothing for it: no link is an advert.',
        'If you open my networks, they will be the ones who know that you have gone. That is why there are only links here, and not their buttons.',
      ],
    },
    rights: {
      title: 'Your rights',
      text: [
        'The law lets you ask what is known about you, correct it, delete it or take it with you. There is little here to do that with, because I keep nothing with your name on it, and that was the idea.',
        'What there is deletes itself: the counters, the next day; the conversation, when you close the tab; and the notes of your browser, whenever you want.',
      ],
    },
    contact: {
      title: 'Who answers',
      text: [
        'I do, Borja Paz Rodríguez. If you have a question, ask me on LinkedIn, GitHub or X. And if my answer does not convince you, there is the Spanish Data Protection Agency.',
        'All that you have read can be checked: the code is open. If one day something changes in what happens with your data, this page changes at the same moment, and what was changed and when is written down.',
      ],
    },
  },
};
