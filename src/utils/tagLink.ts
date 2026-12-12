export const tagLink = (tag: string, section: "blog" | "talks" = "blog") =>
  `/${section}/?q=${encodeURIComponent(`#${tag.toLowerCase()}`)}`;
