import { format } from "date-fns";
import { enUS } from "date-fns/locale";

// Pretend system is GMT+7
process.env.TZ = "Asia/Jakarta";

const today = new Date("2026-02-27T10:33:31.000Z"); // 17:33 GMT+7
const timezoneOffset = today.getTimezoneOffset() * 60000;
const localDate = new Date(today.getTime() - timezoneOffset);

console.log("Original Date string:", today.toLocaleString());
console.log("Shifted localDate string:", localDate.toLocaleString());
console.log("format(today):", format(today, "EEEE", { locale: enUS }));
console.log("format(localDate):", format(localDate, "EEEE", { locale: enUS }));

