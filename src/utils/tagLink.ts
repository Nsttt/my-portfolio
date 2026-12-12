export const tagLink = (tag: string) =>
  `/blog/?q=${encodeURIComponent(`#${tag.toLowerCase()}`)}`;
