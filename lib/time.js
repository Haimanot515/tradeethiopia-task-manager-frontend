// The whole app uses Africa/Addis_Ababa (UTC+3, no daylight saving).
export const toInput = (iso) => new Date(new Date(iso).getTime() + 3 * 3600e3).toISOString().slice(0, 16);
export const fromInput = (v) => `${v}:00+03:00`;
export const today = () => toInput(Date.now()).slice(0, 10);
export const show = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa', dateStyle: 'medium', timeStyle: 'short' });
