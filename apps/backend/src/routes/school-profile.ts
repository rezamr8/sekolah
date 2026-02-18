import { Elysia } from "elysia";

export const schoolProfileRoutes = new Elysia({ prefix: "/school-profile" })
    .get("/", () => {
        return { message: "School Profile route placeholder" };
    });
