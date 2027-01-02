# Cloudflare

What is in front of the site today, how it is set up and why. **The site does not need it to be this one**: what it asks of whoever is there is in [Providers](providers.md#what-it-asks-of-whoever-is-in-front), and each line of this table is something to look for in another.

The free plan is enough, and no key of it goes anywhere: neither in the code nor in the variables of the server. The domain is already there. It can be done by hand or by an agent, with [its MCP server](agent-tooling.md#cloudflare). The only thing in the code is a permission in [`headers.ts`](../../apps/web/src/shared/headers.ts).

| Where                      | What                                                                                             | Why                                                                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNS                        | `bpaz.dev` and `www` to the new server, **proxied** (the orange cloud)                           | Without it there is neither protection nor analytics                                                                                                                                            |
| SSL/TLS                    | **Full (strict)**, once Caddy has its certificate                                                | Also the way to the server is encrypted, and checked. Before the certificate it would be an error                                                                                               |
| Caching, Browser Cache TTL | **Respect Existing Headers**. With other sites in the zone, [a rule](#only-for-this-site)        | If not, it makes longer what the site asks for                                                                                                                                                  |
| Caching, once              | Purge everything on the day of the change                                                        | Nothing of the old page may be left                                                                                                                                                             |
| Web Analytics              | Add `bpaz.dev` and choose **Enable**, not "excluding visitor data in the EU"                     | By default the visits from Europe are not counted, and most of them will be from here                                                                                                           |
| Caching, one rule          | What begins with `/world/`, **eligible for cache**, with the times of the origin                 | It does not know what a `.glb` is, and asks the server for the map in every visit. Near the visitor each piece comes in less than half of the time                                              |
| Security, rate limiting    | One rule: path begins with `/api/`, **more than 50 calls in 10 seconds** from one address, block | The free plan has [one rule](https://developers.cloudflare.com/waf/rate-limiting-rules/), of ten seconds. The assistant has its own limits: this one stops a flood before it gets to the server |
| Bots                       | Agents and search allowed                                                                        | This site wants them. A new domain has them allowed, but have a look                                                                                                                            |
| Speed                      | Rocket Loader **off**                                                                            | It changes the scripts of the page, and our security policy would stop it                                                                                                                       |

**All of this is for the whole zone**, and so for every subdomain. The rule of the free plan cannot look at the name of the site: if another one has an `/api/` too, write `/api/agent` in it, which is the one that costs money.

And what must not be there:

- **A rule that caches everything.** The same address is HTML for people and Markdown for agents, and only the server knows who asks. By default Cloudflare keeps neither pages nor JSON, and that is right. **A cache rule makes what it matches eligible, even if it only talks about browsers**: ours was for the whole site and the pages began to be kept. In `curl -sI https://bpaz.dev/es`, `cf-cache-status` has to say `DYNAMIC`.
- **Any rule that caches `/api/*`.** What Jen says is of whoever asks.

## Only for this site

How it is since 31 December 2026: the zone has other sites, and none of them has noticed. Everything asks for `http.host eq "bpaz.dev"`, except where the free plan cannot.

- **Browsers:** a cache rule with `browser_ttl` as the origin says, only for its files, by their extension.
- **The map:** the rule of `/world/`.
- **Visits:** the analytics are of the whole zone, and to count those from the EU only here, a configuration rule turns them off for `http.host ne "bpaz.dev"` in its twenty-seven countries. The field that says "from the EU" is not in the free plan, and the country is.
- **Jen:** the rule of `/api/agent`, that nobody else has.
- **The purge** is by host, or only of some files. After a version that draws again the pictures of shared links, `/share/`, those are thrown away: they are the only ones that change with the same address.

Cloudflare writes its counter in the pages by itself. It cannot if they say `no-transform`, so the pages do not say it. What [the privacy page](../../packages/content/src/privacy) tells is true while this is so: whoever changes it changes the page too.

**The words of Jen arrive one by one, and nothing has to be turned on.** Cloudflare lets answers through as they come: keeping them until the end is an option of its Enterprise plan, and it is off. It does not pack `text/event-stream`, and hers also say `no-transform`. If nothing at all arrives in 125 seconds it gives up, and she gives up at 30. To see it:

```sh
curl -N https://bpaz.dev/api/agent -H 'content-type: application/json' -d @question.json   # line by line, not all at once
```

## If one day it is another one

What is lost is only what this one does: the counter of visits, and the wall before the server. [The day of a move](providers.md#the-day-of-a-move) says it step by step. In the code, two lines know about it:

- The addresses that the door believes, and the name of its header, at the top of the [`Caddyfile`](../../infra/Caddyfile).
- The permission of its counter in [`headers.ts`](../../apps/web/src/shared/headers.ts). And then, two sentences of [the page of privacy](../../packages/content/src/privacy), in the three languages.
