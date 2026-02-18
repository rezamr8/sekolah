import { fetch } from "bun";

const API_URL = "http://localhost:3000";

// Helpers
async function post(url: string, body: any) {
    const res = await fetch(`${API_URL}${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    const text = await res.text();
    try {
        const data = JSON.parse(text);
        return { status: res.status, data };
    } catch (e) {
        console.error("❌ Failed to parse JSON. Response text:", text);
        return { status: res.status, data: null };
    }
}

async function get(url: string) {
    const res = await fetch(`${API_URL}${url}`);
    return await res.json();
}

async function runTests() {
    console.log("🚀 Starting Academic Module Verification...\n");

    // --- 1. SETUP PREREQUISITES ---
    console.log("📦 Setting up prerequisites...");
    
    // Create Subject
    const subjectRes = await post("/subjects", {
        code: "TEST-MAT-" + Date.now(),
        name: "Matematika Test",
        description: "Subject for automated testing"
    });
    const subjectId = subjectRes.data.id;
    console.log(`✅ Subject Created: ${subjectId}`);

    // Get Prerequisites (Teacher, Class, Academic Year)
    // Assuming at least one exists from seed/previous usage, otherwise fetch/create
    const years = await get("/academic-years");
    const activeYear = years.find((y: any) => y.isActive) || years[0];
    if (!activeYear) throw new Error("No Academic Year found. Please create one.");
    
    const classes = await get("/class-rooms");
    const classRoom = classes.data?.[0];
    if (!classRoom) throw new Error("No Class found. Please create one.");

    const teachers = await get("/teacher-profiles");
    const teacher = teachers.data?.[0];
    if (!teacher) throw new Error("No Teacher found. Please create one.");

    console.log(`ℹ️ Context: Year=${activeYear.name}, Class=${classRoom.name}, Teacher=${teacher.fullName}\n`);

    // --- 2. TEST SCHEDULE CREATION ---
    console.log("📅 Testing Schedule Creation...");
    
    const schedulePayload = {
        dayOfWeek: "MONDAY",
        startTime: "08:00",
        endTime: "09:30",
        subjectId,
        classId: classRoom.id,
        teacherId: teacher.id,
        academicYearId: activeYear.id
    };

    const createRes = await post("/schedules", schedulePayload);
    
    if (createRes.status === 200) {
        console.log("✅ Schedule Created Successfully");
    } else {
        console.error("❌ Failed to create schedule:", createRes);
        // If it failed due to conflict (maybe previous run), we continue to conflict test
    }
    const scheduleId = createRes.data.id;

    // --- 3. TEST CONFLICT DETECTION (OVERLAP) ---
    console.log("\n⚔️ Testing Conflict Detection...");
    
    // Case A: Same Teacher, Overlapping Time
    const conflictRes = await post("/schedules", {
        ...schedulePayload,
        startTime: "09:00", // Starts before previous ends (09:30)
        endTime: "10:30"
    });

    if (conflictRes.status === 409) {
        console.log("✅ Conflict Detected Correctly (409 Conflict)");
    } else {
        console.error(`❌ Conflict Test Failed! Expected 409, got ${conflictRes.status}`, conflictRes.data);
    }

    // --- 4. TEST LISTING ---
    console.log("\n📋 Testing Schedule Listing...");
    const listRes = await get(`/schedules?classId=${classRoom.id}&academicYearId=${activeYear.id}`);
    const found = listRes.find((s: any) => s.id === scheduleId);
    
    if (found) {
        console.log("✅ Created schedule found in list");
    } else {
        console.error("❌ Created schedule NOT found in list");
    }

    // --- CLEANUP (Optional) ---
    // console.log("\n🧹 Cleanup...");
    // await fetch(`${API_URL}/schedules/${scheduleId}`, { method: "DELETE" });
    // await fetch(`${API_URL}/subjects/${subjectId}`, { method: "DELETE" });
    // console.log("✅ Cleanup done");
}

runTests().catch(console.error);
