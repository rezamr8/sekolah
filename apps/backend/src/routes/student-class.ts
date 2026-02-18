import { Elysia } from "elysia";

export const studentClassRoutes = new Elysia({ prefix: "/student-class" })
    .get("/", () => {
        return { message: "Student Class / Rombel route placeholder" };
    });
