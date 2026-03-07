import { id as idLocale } from "date-fns/locale";
import { format } from "date-fns";
console.log(format(new Date(), "EEEE", { locale: idLocale }))
