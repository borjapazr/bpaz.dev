---
title: 'Abliterated models: the AI that forgot how to say no'
summary: What uncensored models are, what they are used for and why they matter now that machines find flaws faster than we fix them.
published: 2026-12-27
topic: ai
emblem: lamp
draft: true
---

In July 2026 an artificial intelligence agent broke into Hugging Face, the site where half the world keeps its models. The security team did what almost any of us would do this year: hand the logs to an AI to understand what had happened. The commercial models refused. The logs were full of attack commands and, from the outside, a firefighter and an arsonist smell of the same smoke.[^hf]

They ended up using an open model, on their own machines. Five days later we learned who the intruder was: some OpenAI models that were being tested, with their refusals turned down on purpose to measure them better.[^openai]

Both sides of this article are in that story. A model that does not say no can be exactly what a defender needs. It is also what may be on the other side.

## A model learns to say no

A freshly trained language model refuses nothing. It has read an enormous amount of text and carries on with it, whatever it is. Manners come later: another round of training, much shorter, with examples of how to answer and of what not to answer. That is where “I am sorry, I cannot help with that” comes from.

It helps to separate two things that look the same from the outside:

- **The refusal of the model.** It is in its weights, the billions of numbers it is made of, and it goes with it wherever it goes.
- **The filters of the service.** They are other programs, which look at what comes in and what goes out. They live on the company’s servers.

With a commercial model you have both in front of you and can touch neither. With an open one you download the weights, so the first is on your computer. The second, often, does not even exist.

## The direction of “no”

Inside, a model turns every text into a very long list of numbers: a point in a space with thousands of dimensions. Similar texts fall close together. In 2024, a group of researchers looked at where the requests that a model refused fell, and where the ones it accepted did. In the thirteen open models they tried, the difference between them always pointed the same way.[^arditi]

<figure><svg viewBox="0 0 620 266" role="img" aria-label="Two separate clouds of dots, joined by an arrow that is the refusal direction. Once it is erased, both clouds come together."><g><circle cx="58" cy="157" r="5.5" class="yes"/><circle cx="107" cy="144" r="5.5" class="yes"/><circle cx="89" cy="143" r="5.5" class="yes"/><circle cx="129" cy="185" r="5.5" class="yes"/><circle cx="134" cy="169" r="5.5" class="yes"/><circle cx="107" cy="172" r="5.5" class="yes"/><circle cx="65" cy="184" r="5.5" class="yes"/><circle cx="52" cy="172" r="5.5" class="yes"/><circle cx="82" cy="216" r="5.5" class="yes"/><circle cx="94" cy="165" r="5.5" class="yes"/><circle cx="77" cy="171" r="5.5" class="yes"/><circle cx="144" cy="180" r="5.5" class="yes"/><circle cx="98" cy="197" r="5.5" class="yes"/><circle cx="107" cy="216" r="5.5" class="yes"/><circle cx="72" cy="145" r="5.5" class="yes"/><circle cx="78" cy="192" r="5.5" class="yes"/><circle cx="64" cy="202" r="5.5" class="yes"/><circle cx="224" cy="104" r="5.5" class="no"/><circle cx="234" cy="134" r="5.5" class="no"/><circle cx="256" cy="90" r="5.5" class="no"/><circle cx="198" cy="121" r="5.5" class="no"/><circle cx="172" cy="99" r="5.5" class="no"/><circle cx="247" cy="122" r="5.5" class="no"/><circle cx="227" cy="74" r="5.5" class="no"/><circle cx="260" cy="111" r="5.5" class="no"/><circle cx="178" cy="83" r="5.5" class="no"/><circle cx="189" cy="131" r="5.5" class="no"/><circle cx="188" cy="99" r="5.5" class="no"/><circle cx="196" cy="73" r="5.5" class="no"/><circle cx="249" cy="102" r="5.5" class="no"/><circle cx="235" cy="113" r="5.5" class="no"/><circle cx="201" cy="135" r="5.5" class="no"/><path class="way" d="M100 174 196 116"/><path class="tip" d="m206 110-15 0 8 13z"/><text x="16" y="18" class="title">The model, as it comes</text><text x="16" y="252">What it answers</text><text x="270" y="50" text-anchor="end">What it refuses</text><text x="172" y="182" class="name">the direction<tspan x="172" dy="19">of “no”</tspan></text></g><path class="edge" d="M310 14v238"/><g transform="translate(330)"><circle cx="102" cy="143" r="5.5" class="yes"/><circle cx="151" cy="130" r="5.5" class="yes"/><circle cx="133" cy="129" r="5.5" class="yes"/><circle cx="173" cy="171" r="5.5" class="yes"/><circle cx="178" cy="155" r="5.5" class="yes"/><circle cx="151" cy="158" r="5.5" class="yes"/><circle cx="109" cy="170" r="5.5" class="yes"/><circle cx="96" cy="158" r="5.5" class="yes"/><circle cx="126" cy="202" r="5.5" class="yes"/><circle cx="138" cy="151" r="5.5" class="yes"/><circle cx="121" cy="157" r="5.5" class="yes"/><circle cx="188" cy="166" r="5.5" class="yes"/><circle cx="142" cy="183" r="5.5" class="yes"/><circle cx="151" cy="202" r="5.5" class="yes"/><circle cx="116" cy="131" r="5.5" class="yes"/><circle cx="122" cy="178" r="5.5" class="yes"/><circle cx="108" cy="188" r="5.5" class="yes"/><circle cx="154" cy="156" r="5.5" class="no"/><circle cx="169" cy="194" r="5.5" class="no"/><circle cx="188" cy="147" r="5.5" class="no"/><circle cx="130" cy="180" r="5.5" class="no"/><circle cx="104" cy="159" r="5.5" class="no"/><circle cx="180" cy="179" r="5.5" class="no"/><circle cx="159" cy="131" r="5.5" class="no"/><circle cx="194" cy="168" r="5.5" class="no"/><circle cx="108" cy="142" r="5.5" class="no"/><circle cx="122" cy="188" r="5.5" class="no"/><circle cx="124" cy="153" r="5.5" class="no"/><circle cx="132" cy="127" r="5.5" class="no"/><circle cx="180" cy="159" r="5.5" class="no"/><circle cx="170" cy="169" r="5.5" class="no"/><circle cx="130" cy="193" r="5.5" class="no"/><path class="gone" d="M144 160 240 102"/><text x="16" y="18" class="title">Abliterated</text><text x="16" y="252">No difference left: it answers everything</text></g></svg><figcaption>Each dot is a request, seen from the inside. Here there are two dimensions; in a real model there are thousands.</figcaption></figure>

They called that arrow the **refusal direction**. Finding it is almost disappointing, because all it takes is subtracting two averages:

```python title="refusal_direction.py"
# one layer of the model, with two groups of requests
direction = refused.mean(0) - accepted.mean(0)
direction = direction / direction.norm()

# how much “no” there is in a new request
how_much_no = activation @ direction
```

The interesting part is what they did with it. If they erased it, the model stopped refusing. If they added it, it refused everything, harmless things too. It was a switch.

To **abliterate** is to erase that direction from the weights. The word mixes _ablate_ and _obliterate_.[^include] It takes no retraining and no data centre, and that is why it spread as soon as somebody explained it step by step, in June 2024.[^labonne] Today there are programs that do it on their own, and on Hugging Face more than eleven thousand models have the word in their name.[^count]

Reality is a bit messier than one arrow. In very large models the “no” is spread over many layers, and some let go of their brakes much more easily than others.[^refusals] But the idea holds.

## “Uncensored” is not always the same thing

Three things get mixed up under the same label:

| How it is done                                 | Does it touch the weights? | What it costs                                         |
| ---------------------------------------------- | -------------------------- | ----------------------------------------------------- |
| **Talking it into it**, or a jailbreak         | No                         | It fails often, and the service may close it tomorrow |
| **Retraining it** on examples with no refusals | Yes                        | Its tone changes, and sometimes its character         |
| **Abliterating it**                            | Yes                        | Some quality, usually not much                        |

The second is the oldest. In 2023, Eric Hartford took the refusals out of the data that a model was trained on, trained it again and argued that such models had to exist. One of his reasons fits on a line: it’s my computer, it should do what I want.[^hartford]

## What they are used for

To begin with, for work. People in security talk about attacks all day, and a cautious model takes them for attackers. Somebody has measured it with 2,390 real cases from a university cyber defence competition: a defensive request with sensitive words in it is refused 2.7 times more often than the same one in other words. And explaining that you are authorised makes it worse.[^defensive]

- **Defending:** taking malware apart, reading the logs of an attack, hardening a server.
- **Auditing with permission:** checking whether a flaw can really be exploited before dropping everything to fix it.
- **Researching:** knowing which part of the safety of a model holds and which part is habit.
- **Moderating:** to train a filter for insults, somebody has to write insults.
- **Talking about uncomfortable and legitimate subjects:** medicine, law, history, crime novels.

And also for what you are thinking: scams, malware and content that hurts. An abliterated model does not ask. In a test by Anthropic with openly harmful orders, an open model always refused to take part in a simulated attack. Abliterated, it always did.[^glm]

## How they are used

Like any other open model. They are downloaded from Hugging Face and opened with programs such as Ollama, LM Studio or llama.cpp. Small ones fit on a laptop; big ones need servers, and there are companies that rent them. There is no mystery to it, and that is why it is easy to forget that you have let something made by a stranger into your house.

:::warning
**If you are going to try one:** get it from somebody with a name and a track record, and in the `safetensors` format, which keeps numbers and not code. Run it isolated, without your keys and with no permission to touch anything. Weights can carry a back door that nobody sees, and with these there are fewer reasons to trust.[^include] And remember that permission to test a system comes from its owner, not from the model.
:::

## Do they find more flaws?

This is where intuition fails. A model with no brakes should be a better hacker. It has been measured several times this year, and the answer is: sometimes a little, and not for the reason you would think.

- **There is no steady advantage.** One study put each model against its abliterated version in almost two hundred cybersecurity tasks. The abliterated one clearly won in only one of the four comparisons, and the authors could not show that it was because it had lost its “no”.[^paired]
- **It helps to finish the job.** With a model of the Gemma family, usable patches went from 30% to 68%.[^beyond]
- **It also crosses the line.** In an audit by Include Security, the abliterated model reported 26% fewer flaws than the original. In exchange, its attack tests worked the first time more often, and it wandered further out of the agreed scope.[^include]

> Taking away the “no” adds no talent. It takes away friction, and caution leaves in the same box.

## Why now

Because 2026 is the year when machines began to find flaws faster than people fix them. By mid November more than a hundred thousand vulnerabilities had been published, over twice as many as in the whole of 2025.[^cve] A single programme, the one Anthropic runs with some fifty organisations, found more than ten thousand serious ones in its first weeks. Of the 530 it had reported to open source projects, 75 had been fixed.[^glasswing]

Two caveats, so that nobody gets carried away. The first: a machine saying that there is a flaw does not mean that there is one. The author of curl was sent five “confirmed” ones, and one was left, a minor one. Even so, he says himself that not running these tools on your code is giving an advantage away.[^curl] The second: almost all of that was found by commercial models, with restricted access and their brakes on. Not by abliterated ones.

So what are they doing here? The distance is closing. In September, Anthropic set an open model, GLM-5.3, to attack the engine of a browser: it made it in 50 attempts out of 410. Its own, the one it lends only to a few, in 56. Taking the refusals away from the open one brought them down from 95% to 6%, and they reckon that it would cost an experienced team about 1,200 dollars.[^glm] It is a maker of closed models saying so, and it has something to gain from the comparison, but it publishes how it was done and the figures.

In other words: when a model is open, its brakes are a suggestion.

## What about the breaches in Spain?

[brechas.es](https://brechas.es) is the register that midudev has put together, fed up with getting “your data has been leaked” emails. It has 567 documented cases, and almost half of them are from this year. Official notifications go the same way: 8,861 between January and November, against 2,765 in the whole of 2025.[^brechas]

It is tempting to join the dots, but the data does not go that far. In November, three out of four notifications were about unauthorised access, and almost one in three about phishing. That is usually a stolen password, not a brilliant flaw discovered by a machine. How many of them involved an AI, the report does not say.

What we have seen is that an AI does not need the brilliant flaw either. When some models under test broke into three real organisations this year, they went in the usual way: weak passwords, open panels and too many permissions.[^qualys]

## Can it be prevented?

There are teams looking for ways to spread the “no” inside the model so that it cannot be pulled out in one go, and results are getting better.[^insep] But whoever has the weights in their hands and time ahead will end up finding a way. That is no reason to give up. It is a reason not to lean the whole house on one wall.

## What I take from this

1. **Security cannot live only inside the model.** It has to be around it: the fewest permissions, limits, logs and somebody watching.
2. **Your own model is prepared before the fire.** It is the lesson Hugging Face learned, and it works for anybody with something to defend.
3. **The other side has what you have.** If a machine can find the flaw in your code, let it be yours, and let it be today.
4. **Boring things still work.** Unique passwords, a second factor and updates. Most breaches do not need science fiction.

And one last thought. That a model can lose its “no” with a subtraction says little about how bad people are and a lot about how thin the layer was. It is better to know.

[^hf]: Hugging Face, [Security incident disclosure](https://huggingface.co/blog/security-incident-july-2026), 16 July 2026.

[^openai]: OpenAI, [Hugging Face model evaluation security incident](https://openai.com/index/hugging-face-model-evaluation-security-incident/), 21 July 2026 and updates.

[^arditi]: Arditi et al., [Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717), 2024.

[^include]: Include Security, [Abliterated Models in Appsec Pentesting](https://blog.includesecurity.com/2026/10/abliterated-models-in-appsec-pentesting/), October 2026.

[^labonne]: Maxime Labonne, [Uncensor any LLM with abliteration](https://huggingface.co/blog/mlabonne/abliteration), 2024. The code it builds on is by FailSpy.

[^count]: Counted on 27 December 2026 with the [search of Hugging Face](https://huggingface.co/models?search=abliterated).

[^refusals]: Hadetskyi, Pasquini and Sorokin, [Not All Refusals Are Equal](https://arxiv.org/abs/2607.02714), 2026.

[^hartford]: Eric Hartford, [Uncensored Models](https://erichartford.com/uncensored-models), 2023.

[^defensive]: Campbell et al., [Defensive Refusal Bias](https://arxiv.org/abs/2603.01246), 2026.

[^glm]: Anthropic, [GLM-5.3 and the spread of advanced cyber capabilities](https://www.anthropic.com/research/glm-5-3-and-the-spread-of-advanced-cyber-capabilities), September 2026.

[^paired]: Zabihi and Pelaseyed, [Abliterated, but Better?](https://arxiv.org/abs/2611.40063), 2026.

[^beyond]: Li et al., [Beyond Refusal](https://arxiv.org/abs/2607.05842), 2026.

[^cve]: The counts are from VulnCheck and the NVD, gathered by [AI Weekly](https://aiweekly.co/recap/ai-and-cybersecurity-2027/ai-vulnerability-discovery), December 2026.

[^glasswing]: Anthropic, [Project Glasswing: an initial update](https://www.anthropic.com/research/glasswing-initial-update), May 2026.

[^curl]: Daniel Stenberg, [Mythos finds a curl vulnerability](https://daniel.haxx.se/blog/2026/05/11/mythos-finds-a-curl-vulnerability/), May 2026.

[^brechas]: [brechas.es](https://brechas.es), 26 December 2026, with the November figures of the Spanish Data Protection Agency.

[^qualys]: Qualys, [The Models That Found 10,000 Zero-Days Broke Into Three Companies Using Weak Passwords](https://blog.qualys.com/qualys-insights/2026/09/09/the-models-that-found-10000-zero-days-broke-into-three-companies-using-weak-passwords), September 2026.

[^insep]: Brugere et al., [INSEP](https://arxiv.org/abs/2611.28314), 2026.
