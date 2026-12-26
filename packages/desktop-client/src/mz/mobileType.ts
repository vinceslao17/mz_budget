/**
 * MZ phone type sizes: design pixels as rem, so the phone's text-size setting
 * scales them. The root is 13 px at the default setting (see index.html).
 */
export const rem = (px: number) => `${px / 13}rem`;
