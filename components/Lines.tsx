import { Fragment } from 'react';

/* Shows text with its line breaks. With `dot`, the orange full stop is added at the end. */
export default function Lines({ text, dot = false }: { text: string; dot?: boolean }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, i) => {
        const last = i === lines.length - 1;
        const shown = last && dot ? line.replace(/\.+$/, '') : line;
        return (
          <Fragment key={i}>
            {shown}
            {last && dot && <span className="dot">.</span>}
            {!last && <br />}
          </Fragment>
        );
      })}
    </>
  );
}
