import { api } from "./src/lib/api"
async function test() {
   try {
     const res = await api.get("/journals/my-schedules?date=2026-02-27&dayOfWeek=FRIDAY", {
       headers: {
          cookie: "better-auth.session_token=random-fake-cookie"
       }
     })
     console.log("Success:", res.data)
   } catch(e: any) {
     console.error("Error from /journals/my-schedules:", e.response?.data)
   }
}
test()
