import {
  isLocale,
  type Locale,
  locales,
  placeIds,
  secretIds,
  placeIdSchema,
} from '@bpaz/contracts';

import { articleSources } from '../../generated/article-sources.ts';
import { findArticle, type LibraryOptions, listArticles } from '../articles/library.ts';
import { makingIds, makingTexts, repository, withDocumentation } from '../making/index.ts';
import { connectPages } from '../pages/index.ts';
import { noteIds, parchmentTexts } from '../parchment/index.ts';
import { placeTexts } from '../places/index.ts';
import { privacyIds, privacyTexts } from '../privacy/index.ts';
import { profile } from '../profile/profile.ts';
import { secretTexts } from '../secrets/index.ts';
import { siteTexts } from '../site/index.ts';

const origin = 'https://bpaz.dev';
const link = (title: string, href: string) => `[${title}](${href})`;
const page = (locale: Locale, path: string) => origin + `/${locale}${path}`;
const lines = (...parts: readonly (string | false | undefined)[]) =>
  `${parts.filter((part) => typeof part === 'string').join('\n\n')}\n`;
const list = (items: readonly string[]) => items.map((item) => `- ${item}`).join('\n');

function home(locale: Locale, options: LibraryOptions): string {
  const { home: text, meta, navigation } = siteTexts[locale];
  const articles = listArticles(locale, options);
  return lines(
    `# Borja Paz`,
    `**${text.trade.role} ${text.trade.at} Inditex.** ${text.trade.about}`,
    text.lead,
    `## ${text.latest}`,
    articles.length > 0
      ? list(articles.map(({ slug, title }) => link(title, page(locale, `/writing/${slug}`))))
      : siteTexts[locale].writing.empty,
    `## ${text.curiosity}`,
    list(text.facts.map(({ year, title, text: fact }) => `**${year}. ${title}.** ${fact}`)),
    `## ${text.problem}`,
    text.problemText,
    list(text.principles.map(({ title, text: how }) => `**${title}.** ${how}`)),
    `## ${meta.title}`,
    list([
      link(navigation.about, page(locale, '/about')),
      link(navigation.writing, page(locale, '/writing')),
      link(siteTexts[locale].world.title, page(locale, '/world')),
      link(makingTexts[locale].title, page(locale, '/making')),
      link(connectPages[locale].title, page(locale, '/connect')),
      link(privacyTexts[locale].title, page(locale, '/privacy')),
    ]),
  );
}

function about(locale: Locale): string {
  const { about: text } = siteTexts[locale];
  return lines(
    `# ${text.title}`,
    text.lead,
    text.drive,
    text.team,
    `## ${text.way}`,
    ...text.stages.map(({ title, when, text: what, did = [], tools = [] }) =>
      [
        `### ${title}`,
        `*${when}.* ${what}`,
        did.length > 0 &&
          list(
            did.map((step) =>
              [`**${[step.when, step.title].filter(Boolean).join('. ')}.**`, step.text].join(' '),
            ),
          ),
        tools.length > 0 && tools.join(', '),
      ]
        .filter((part) => typeof part === 'string')
        .join('\n\n'),
    ),
    `## ${text.forFun}`,
    list(
      text.projects.map(
        ({ title, year, href, text: what, tools }) =>
          `${href ? link(title, href) : `**${title}**`} (${year}): ${what} ${tools.join(', ')}.`,
      ),
    ),
    `## ${text.craft}`,
    list(text.habits.map(({ title, text: how }) => `**${title}.** ${how}`)),
    `> ${text.quote.text}\n>\n> ${text.quote.author}`,
    `## ${text.toolbox}`,
    text.toolboxLead,
    list(text.tools.map(({ title, text: what }) => `**${title}:** ${what}`)),
    `## ${text.talk}`,
    text.talkText,
    list(Object.entries(profile.profiles).map(([name, href]) => link(name, href))),
  );
}

function making(locale: Locale): string {
  const { title, lead, sections, code } = makingTexts[locale];
  const linked = (text: string) =>
    withDocumentation(text, locale)
      .map(({ text: piece, href }) => (href ? link(piece, href) : piece))
      .join('');
  return lines(
    `# ${title}`,
    lead,
    ...makingIds.map((id) => `## ${sections[id].title}\n\n${linked(sections[id].text)}`),
    link(code, repository),
  );
}

function connect(locale: Locale): string {
  const { title, summary } = connectPages[locale];
  return lines(`# ${title}`, summary, articleSources[`${locale}/pages/connect`] ?? '');
}

function privacy(locale: Locale): string {
  const { title, lead, sections } = privacyTexts[locale];
  return lines(
    `# ${title}`,
    lead,
    ...privacyIds.map((id) => `## ${sections[id].title}\n\n${sections[id].text.join('\n\n')}`),
  );
}

function writing(locale: Locale, options: LibraryOptions): string {
  const { title, lead, empty } = siteTexts[locale].writing;
  const articles = listArticles(locale, options);
  return lines(
    `# ${title}`,
    lead,
    articles.length === 0
      ? empty
      : list(
          articles.map(
            ({ slug, title: name, summary, published }) =>
              `${link(name, page(locale, `/writing/${slug}`))} (${published}): ${summary}`,
          ),
        ),
  );
}

function article(locale: Locale, slug: string, options: LibraryOptions): string | null {
  const found = findArticle(slug, locale, options);
  const source = found && articleSources[`${found.locale}/${slug}`];
  if (!found || source === undefined) return null;
  return lines(`# ${found.title}`, `*Borja Paz, ${found.published}.* ${found.summary}`, source);
}

function world(locale: Locale): string {
  const { title, lead, places } = siteTexts[locale].world;
  const { title: hidden, notes } = parchmentTexts[locale];
  const secrets = secretTexts[locale];
  return lines(
    `# ${title}`,
    lead,
    `## ${places}`,
    list(placeIds.map((id) => link(placeTexts[locale][id].name, page(locale, `/world/${id}`)))),
    `## ${hidden}`,
    list(secretIds.map((id) => `**${secrets[id].name}.** ${secrets[id].how}`)),
    list(noteIds.map((id) => `**${notes[id].title}.** ${notes[id].text}`)),
  );
}

/** An agent that only gets words does not know what is at the same address for whoever opens it. */
const inSight: Readonly<Record<Locale, string>> = {
  es: 'Abre esta misma dirección en un navegador y lo ves en el mapa en 3D',
  gl: 'Abre este mesmo enderezo nun navegador e velo no mapa en 3D',
  en: 'Open this same address in a browser and you see it on the 3D map',
};

function place(locale: Locale, name: string): string | null {
  const id = placeIdSchema.safeParse(name).data;
  if (!id) return null;
  const { name: title, paragraphs, list: rows, links = [] } = placeTexts[locale][id];
  const here = rows?.after ?? paragraphs.length;
  return lines(
    `# ${title}`,
    ...paragraphs.slice(0, here),
    rows && list(rows.rows.map(({ term, text }) => `**${term}.** ${text}`)),
    ...paragraphs.slice(here),
    links.length > 0 &&
      list(links.map(({ label, href, text }) => link(label, href) + (text ? `: ${text}` : ''))),
    `${inSight[locale]}: ${page(locale, `/world/${id}`)}`,
  );
}

/** Any page of the site as Markdown, from its address. Null when there is no such page. */
export function markdownOf(address: string, options: LibraryOptions): string | null {
  const [, locale, section, name, ...rest] = address.replace(/\/$/, '').split('/');
  if (!isLocale(locale) || rest.length > 0) return null;
  if (name !== undefined) {
    if (section === 'writing') return article(locale, name, options);
    return section === 'world' ? place(locale, name) : null;
  }
  switch (section) {
    case undefined:
      return home(locale, options);
    case 'about':
      return about(locale);
    case 'making':
      return making(locale);
    case 'connect':
      return connect(locale);
    case 'privacy':
      return privacy(locale);
    case 'writing':
      return writing(locale, options);
    case 'world':
      return world(locale);
    default:
      return null;
  }
}

const markdown = (path: string) => `${page('en', path)}.md`;

/** The way in for a language model: what there is and where. See https://llmstxt.org. */
export function indexForAgents(options: LibraryOptions): string {
  const text = siteTexts.en;
  const articles = listArticles('en', options);
  return lines(
    '# Borja Paz',
    `> ${text.home.trade.role} at Inditex, from Galicia. ${text.meta.description}`,
    `The site is in Spanish, Galician and English: ${locales.join(', ')}. Every page is also Markdown: add \`.md\` to its address, or ask for \`text/markdown\`.`,
    '## Pages',
    list([
      `${link('About', markdown('/about'))}: his career, his projects and what he works with`,
      `${link('Writing', markdown('/writing'))}: every article`,
      `${link('How it is made', markdown('/making'))}: the site itself, from the map to the assistant`,
      `${link('The world', markdown('/world'))}: the places of his miniature Galicia`,
      `${link('Connect your assistant', markdown('/connect'))}: MCP, A2A, AG-UI, WebMCP, the API and the feeds, with examples`,
      `${link('Privacy', markdown('/privacy'))}: what happens with the data of a visitor`,
    ]),
    articles.length > 0 && '## Articles',
    articles.length > 0 &&
      list(
        articles.map(
          ({ slug, title, summary }) => `${link(title, markdown(`/writing/${slug}`))}: ${summary}`,
        ),
      ),
    '## For agents',
    list([
      `${link('Everything that can be used here', `${origin}/.well-known/ard.json`)}, in one catalogue`,
      `MCP server, only for reading: \`${origin}/api/mcp\` (Streamable HTTP, no key). Tools: search, read, ask_jen`,
      `Jen, his assistant, through A2A: ${link('agent card', `${origin}/.well-known/agent-card.json`)}`,
      `The profile as JSON: \`curl ${origin}\``,
      'In the browser, the page offers its tools through WebMCP: search_site, read_page, open_page, go_to_place, start_tour, change_display, ask_jen',
    ]),
    '## Optional',
    list([
      ...placeIds.map((id) => {
        const { name, paragraphs } = placeTexts.en[id];
        return `${link(name, markdown(`/world/${id}`))}: ${paragraphs[0]}`;
      }),
      `${link('The code', repository)}: TypeScript, Three.js, Blender and Mastra, with its decisions and lessons`,
    ]),
  );
}
