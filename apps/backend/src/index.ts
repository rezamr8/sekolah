import { Elysia } from "elysia";
import { swagger } from "@elysiajs/swagger";
import { cors } from "@elysiajs/cors";
import { auth } from "./auth";
import { academicYearRoutes } from "./routes/academic-year";
import { classRoomRoutes } from "./routes/class-room";
import { userRoutes } from "./routes/user";
import { subjectRoutes } from "./routes/subject";
import { studentProfileRoutes } from "./routes/student-profile";
import { parentProfileRoutes } from "./routes/parent-profile";
import { teacherProfileRoutes } from "./routes/teacher-profile";
import { scheduleRoutes } from "./routes/schedule";
import { schoolProfileRoutes } from "./routes/school-profile";
import { studentClassRoutes } from "./routes/student-class";
import { journalRoutes } from "./routes/journal";
import { attendanceRoutes } from "./routes/attendance";
import { assessmentRoutes } from "./routes/assessment";
import { ppdbRoutes } from "./routes/ppdb";
import { taskAssignmentRoutes } from "./routes/task-assignment";
import { teacherAbsenceRoutes } from "./routes/teacher-absence";
import { userInfoRoutes } from "./routes/user-info";

const app = new Elysia()
    .use(swagger())
    .use(cors({
        origin: true,
        credentials: true,
        allowedHeaders: ["Content-Type", "Authorization"],
    }))
    .get("/uploads/*", ({ params }) => {
        const filePath = `public/uploads/${params['*']}`;
        const file = Bun.file(filePath);
        return new Response(file);
    })
    .get("/", () => "Hello Elysia")
    .all("/api/auth/*", ({ request }) => auth.handler(request))
    .use(academicYearRoutes)
    .use(classRoomRoutes)
    .use(userRoutes)
    .use(subjectRoutes)
    .use(studentProfileRoutes)
    .use(parentProfileRoutes)
    .use(teacherProfileRoutes)
    .use(scheduleRoutes)
    .use(schoolProfileRoutes)
    .use(studentClassRoutes)
    .use(journalRoutes)
    .use(attendanceRoutes)
    .use(assessmentRoutes)
    .use(ppdbRoutes)
    .use(taskAssignmentRoutes)
    .use(teacherAbsenceRoutes)
    .use(userInfoRoutes)
    .listen(3000);

console.log(
    `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
