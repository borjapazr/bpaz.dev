# Open questions

Only Borja can answer these. Each one has a recommendation and says what it blocks. Anything about people who are not public is asked and written down outside this repository.

## Before publishing

| #   | Question                                                                                  | Recommendation                                                                                                                                                        | Blocks                                     |
| --- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1   | Which provider pays for Jen?                                                              | Claude API, pay as you go, with Haiku 5.5: 5 USD to start and a hard limit. See [Assistant](../architecture/assistant.md#model). Without it she works with search     | Jen talking                                |
| 3   | Can the name and look of LP45 be used? It closed, and the brand may have an owner         | Ask, or change two letters                                                                                                                                            | The world, published                       |
| 4   | Are companies, dates and client names fine as they are written?                           | Review the About page line by line                                                                                                                                    | The website                                |
| 5   | Does everybody who could be recognised agree to appear?                                   | Until there is a written yes, the piece and its text stay out of the repository                                                                                       | Those pieces                               |
| 6   | Should `curl bpaz.dev` keep showing the email, as it does today?                          | No: the new one leaves it out, and the site says how to get in touch                                                                                                  | –                                          |
| 16  | Are the cards of the house, the hairdresser's and the farm fine? They speak of his family | Read them on the map, in the three languages                                                                                                                          | The world, published                       |
| 17  | An account of whoever makes the sounds and the music                                      | ElevenLabs, its cheapest plan for one month: `ELEVENLABS_API_KEY` in `.env`. See [0023](../architecture/decisions/0023-recordings-over-the-sound-made-on-the-spot.md) | The trailer, and the recordings of the map |
| 7   | Is the first article ready to go out?                                                     | Read it and remove `draft: true`                                                                                                                                      | The blog                                   |

## To make it better

| #   | What                                                             | For                                             |
| --- | ---------------------------------------------------------------- | ----------------------------------------------- |
| 8   | Memories of Frades: one story worth telling                      | The first stop, which still lacks the best part |
| 9   | Is Copita like this? Her ears, her tail and her coat are a guess | Her Blender model                               |
| 10  | How the three Skape Squad friends look, roughly                  | The bikes                                       |
| 11  | Where exactly Gradiant was inside the CITEXVI                    | The sign on the glass                           |
| 13  | Real weight of each skill on the furancho board                  | The menu                                        |
| 14  | Which networks go on the stones, besides GitHub, LinkedIn and X  | The stones                                      |
| 15  | A photo of the outside of LP45                                   | It is our own design now                        |
| 18  | How his brother looks: hair, build, what he wears                | His model, in `art/pieces/mauro.py`             |

## Answered

| Question                                       | Answer                                                                                           | When             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------- |
| TanStack Start or something else?              | TanStack Start. See [0002](../architecture/decisions/0002-tanstack-start-for-the-website.md)     | 27 December 2026 |
| Linter and formatter                           | Oxc. See [0013](../architecture/decisions/0013-oxc-and-lefthook.md)                              | 27 December 2026 |
| Code, comments and commits in English          | Yes. See [0010](../architecture/decisions/0010-english-code-three-language-site.md)              | 26 December 2026 |
| Can the logos of Inditex and Plexus be used?   | Yes                                                                                              | 27 December 2026 |
| What does he look like, and what does he wear? | As in the photo that he sent: `art/lib/portrait.py`. A grey sweatshirt, jeans and white sneakers | 27 December 2026 |
| Basketball or football?                        | Football, on a meadow and in normal clothes                                                      | 27 December 2026 |
| Does the Max subscription pay for Jen?         | No. She needs something cheap of her own                                                         | 27 December 2026 |
| Do the people of the village agree to appear?  | Yes. Borja keeps their consent, and it never goes with an address                                | 27 December 2026 |
| Who makes the music of the trailer?            | A model, and not our code                                                                        | 27 December 2026 |
