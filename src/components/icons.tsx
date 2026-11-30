const P = (d: string) => () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d.split('|').map((x, i) => <path key={i} d={x} />)}
  </svg>
);

export const IconDumbbell = P('M6 7v10|M3 9v6|M18 7v10|M21 9v6|M6 12h12');
export const IconHistory = P('M3 12a9 9 0 1 0 3-6.7L3 8|M3 3v5h5|M12 7v5l3 2');
export const IconTrophy = P('M8 21h8|M12 17v4|M7 4h10v5a5 5 0 0 1-10 0z|M17 5h3v2a3 3 0 0 1-3 3|M7 5H4v2a3 3 0 0 0 3 3');
export const IconList = P('M8 6h13|M8 12h13|M8 18h13|M3 6h.01|M3 12h.01|M3 18h.01');
export const IconGear = P('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z|M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z');
export const IconCheck = P('M5 12l5 5L20 7');
export const IconBack = P('M15 18l-6-6 6-6');
export const IconMore = P('M12 6h.01|M12 12h.01|M12 18h.01');
export const IconPlus = P('M12 5v14|M5 12h14');
export const IconX = P('M18 6L6 18|M6 6l12 12');
export const IconInfo = P('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z|M12 16v-4|M12 8h.01');
export const IconUp = P('M18 15l-6-6-6 6');
export const IconDown = P('M6 9l6 6 6-6');
export const IconTimer = P('M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M12 10v4l2 2|M9 2h6');
export const IconSearch = P('M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.3-4.3');
