/** Small pictures of faces and things, the colour of their skin, what joins them, and half of one that is still coming. */
const pictures = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Surrogate}|\u{FE0F}|\u{200D}/gu;

/**
 * How she speaks, as the rest of the site: with no exclamation marks and no emoji. She is told so, and now and then a model
 * forgets. What has already been said does not change with what comes after, so it also works while she is still writing.
 */
export const inHerVoice = (text: string): string =>
  text
    .replaceAll(pictures, '')
    .replaceAll('¡', '')
    .replaceAll(/(?<=[!?.…])!/gu, '')
    .replaceAll('!', '.');
