/**
 * What the next version is called and what it brings, read from the commits: a `fix` is one more at the end, a `feat`
 * is one more in the middle and a `BREAKING CHANGE` is a new number at the front. Nobody writes a version by hand, and
 * nothing is committed: a version is a tag and a page on GitHub. See docs/contributing/deployment.md
 */
const preset = 'conventionalcommits';

/** @type {import('semantic-release').GlobalConfig} */
export default {
  branches: ['main'],
  tagFormat: 'v${version}',
  plugins: [
    ['@semantic-release/commit-analyzer', { preset }],
    ['@semantic-release/release-notes-generator', { preset }],
    // It does not go round writing in every pull request that is already closed
    [
      '@semantic-release/github',
      { successCommentCondition: false, failCommentCondition: false, releasedLabels: false },
    ],
  ],
};
