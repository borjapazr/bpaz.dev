/**
 * The address of the picture of a link that somebody shares, in `public`. It says which version it is of: they keep their
 * name when they are drawn again, and whoever is in front of the site, or shows the link, would go on with the old one.
 */
export const sharedPicture = (name = 'share'): string =>
  `https://bpaz.dev/${name}.jpg?v=${import.meta.env['VITE_SHARE_VERSION']}`;
