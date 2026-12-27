# Packages

What the two apps share. None of them knows that the apps exist.

| Package                  | Answers                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- |
| [`contracts`](contracts) | How do the parts talk? Languages, places, actions, questions and addresses, in Zod |
| [`content`](content)     | What does the site say? Every text in three languages, the articles and the search |
| [`map-data`](map-data)   | Where is each place, and how does the camera look at it?                           |
| [`config`](config)       | How strict is TypeScript here?                                                     |

They are used as TypeScript, with no build of their own. Only `content` has one: it turns the articles into HTML.

Adding a language or a place starts in `contracts`. From there, the compiler asks for everything that is missing.
