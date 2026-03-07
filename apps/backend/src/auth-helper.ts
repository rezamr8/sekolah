import { auth } from "./auth";

export async function getCurrentUser(cookie: string | undefined) {
  if (!cookie) return null;
  
  try {
    const session = await auth.api.getSession({ 
      headers: new Headers({ cookie: cookie as string }) 
    });
    return session?.user || null;
  } catch (e) {
    return null;
  }
}

export function requireAuth(cookie: string | undefined) {
  if (!cookie) {
    throw new Error("Unauthorized");
  }
  return true;
}

export function requireRole(cookie: string | undefined, role: string) {
  if (!cookie) {
    throw new Error("Unauthorized");
  }
  
  const session = auth.api.getSession({ 
    headers: new Headers({ cookie: cookie as string }) 
  });
  
  if (!session) {
    throw new Error("Unauthorized");
  }
  
  return true;
}

export function isAdmin(cookie: string | undefined) {
  if (!cookie) return false;
  
  try {
    const session = auth.api.getSession({ 
      headers: new Headers({ cookie: cookie as string }) 
    });
    return session && session.user.role === 'ADMIN';
  } catch {
    return false;
  }
}

export function isTeacher(cookie: string | undefined) {
  if (!cookie) return false;
  
  try {
    const session = auth.api.getSession({ 
      headers: new Headers({ cookie: cookie as string }) 
    });
    return session && session.user.role === 'TEACHER';
  } catch {
    return false;
  }
}

export function isStudent(cookie: string | undefined) {
  if (!cookie) return false;
  
  try {
    const session = auth.api.getSession({ 
      headers: new Headers({ cookie: cookie as string }) 
    });
    return session && session.user.role === 'STUDENT';
  } catch {
    return false;
  }
}
