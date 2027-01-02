# Search engines

So that the site is found. **After a new article there is almost nothing to do**: they read the map of the site by themselves. What is done only once was done on 31 December 2026, and is further down.

## After a new article

| Who    | By itself                                                                    | To make it sooner                                                                                             |
| ------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Google | It reads the map of the site again in some days, and finds the article there | Search Console, _URL inspection_, the address of the article in each language and **Request indexing**. Borja |
| Bing   | The same                                                                     | `node tools/search/tell-search-engines.ts --send`, once the article is on the air. Only when Borja says so    |

## The first time

In this order.

### Google

1. Open [Search Console](https://search.google.com/search-console) and add a property of type **Domain**: `bpaz.dev`. It is the one that counts `www`, `http` and every language together.
2. It asks for a record in the DNS. If Cloudflare is in its list, it does it by itself after signing in. If not: in Cloudflare, _DNS → Records → Add_, type `TXT`, name `@`, and the text that starts with `google-site-verification=`. Then **Verify**. It may take from minutes to a couple of days, and [the record stays for ever](https://support.google.com/webmasters/answer/9008080).
3. _Sitemaps_: write `https://bpaz.dev/sitemap.xml` and send it. It has to say **Success**, with as many pages as it has.
4. _URL inspection_, at the top: paste each of these and press **Request indexing**. The rest will be found from them.

   ```text
   https://bpaz.dev/es
   https://bpaz.dev/gl
   https://bpaz.dev/en
   https://bpaz.dev/es/about
   https://bpaz.dev/es/writing/how-this-site-was-made
   https://bpaz.dev/es/writing/abliterated-models
   https://bpaz.dev/es/writing/blood-programming-language
   ```

5. A week later, look at _Pages_: what has got in, and what has not and why. That the pages in Galician take longer is normal. _Performance_ says for which words people find it.

### Bing, and those who read from it

1. [Bing Webmaster Tools](https://www.bing.com/webmasters): sign in and choose to **import from Google Search Console**. Nothing has to be verified again. See in _Sitemaps_ that ours is there.
2. Tell it which pages there are, without waiting for it to come. The same when there is a new article:

   ```sh
   node tools/search/tell-search-engines.ts          # what it would say
   node tools/search/tell-search-engines.ts --send   # and says it
   ```

   It uses [IndexNow](https://www.indexnow.org). Cloudflare has something like it, Crawler Hints, and [it is no use here](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/): it only tells of what it keeps in its cache, and our pages are not there.

### See it as others see it

| Where                                                              | What with                              | What has to come out                                                  |
| ------------------------------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------- |
| [Rich results](https://search.google.com/test/rich-results)        | An article, and `/es/about`            | Article, breadcrumbs and profile page, with no errors                 |
| [PageSpeed Insights](https://pagespeed.web.dev)                    | `/es`, an article and `/es/world/vigo` | [Close to these](../architecture/performance.md#what-lighthouse-says) |
| [Is it agent ready](https://isitagentready.com)                    | `https://bpaz.dev`                     | What it does not find, and why                                        |
| [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector) | `/es` and an article                   | The picture and the title. It also makes it forget the old page       |
| [SSL Labs](https://www.ssllabs.com/ssltest)                        | `bpaz.dev`                             | A or better                                                           |
| Claude or ChatGPT, as a connector                                  | `https://bpaz.dev/api/mcp`             | "Show me the lighthouse on the map of bpaz" gives a card              |

### Say that it is yours

Put `https://bpaz.dev` on the profiles of GitHub, LinkedIn and X. The site says that those profiles are his, and search engines believe it when they say it too. In GitHub, also in the _About_ of the repository.
