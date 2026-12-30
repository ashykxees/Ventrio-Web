import { Fragment } from "react";

/** Renders `*word*` segments of a heading in the gold serif italic accent. */
export function Accented({ text }: { text: string }) {
  const parts = text.split(/\*([^*]+)\*/);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <em
            key={index}
            className="accent"
          >
            {part}
          </em>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function plainText(text: string) {
  return text.replace(/\*/g, "");
}
