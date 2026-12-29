import { dayLabel, time } from "../schedule/format";

const TZ = "Europe/Berlin";
/** „Mo., 28.12. 14:00“ */
export const when = (iso: string): string => `${dayLabel(Date.parse(iso), TZ)} ${time(Date.parse(iso), TZ)}`;
