import { format } from "date-fns";
import { enUS } from "date-fns/locale";
console.log(format(new Date(), "EEEE", { locale: enUS }).toUpperCase());
