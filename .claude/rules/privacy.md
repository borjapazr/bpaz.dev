# Privacy

- This repository is public. `.private/` holds the sketches, the voice notes, the photos of people, the keys
  and everything that waits for consent. It is ignored by Git. Never copy anything from there, or describe
  it, in a tracked file, a commit, an issue or a message. What a task needs does not live there: if something
  does, say so, and Borja decides. See decision 0030.
- A model, a picture or a sound is opened and looked at before it is committed: what is written inside, and what
  is seen or heard. The exact list goes to Borja before the first push: what is pushed is public for ever.
- `pnpm guard` looks for private data. If it finds something, remove it: do not relax the pattern.
- Keys live in `.env` files, on the server or in GitHub secrets. Never print them.
- Some external skills propose sending reports to their authors, such as the feedback of Mastra. Not from here: nothing about this project goes to an outside service without asking Borja.
