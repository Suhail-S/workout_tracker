// Date helpers. All dates are handled as local "YYYY-MM-DD" strings; the client sends its own
// "today" so the server's timezone never matters.

const pad = (n) => String(n).padStart(2, "0");

export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const isValidDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export const parseDate = (s) => new Date(`${s}T12:00:00`);

export const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

/** Monday of the week containing the given date. */
export const mondayOf = (s) => {
  const d = parseDate(s);
  const wd = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - wd);
  return isoDate(d);
};

/** Use the client-supplied date when valid, otherwise the server's today. */
export const dateOrToday = (s) => (isValidDate(s) ? s : isoDate(new Date()));
