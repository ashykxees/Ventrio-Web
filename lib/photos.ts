// Photos shown on the home page. To use a real photo, put the file in `public/photos/`
// and set `src` to its path, e.g. "/photos/hero.jpg". Leave `src` as null to show a placeholder.
// Only use photos you have permission for, including a parent's permission for anyone under 18.
export type SitePhoto = {
  src: string | null;
  alt: string;
};

export const PHOTOS = {
  hero: {
    src: null,
    alt: "Young entrepreneurs working together at a Ventrio event",
  },
  founder: {
    src: null,
    alt: "Griffin, founder of Ventrio",
  },
} satisfies Record<string, SitePhoto>;
