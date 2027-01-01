import { inTime } from "../../../../server/database";
import { logFailure } from "../../../../server/log";
import type { TeacherId } from "../../../../server/login";
import { teacherFrom } from "../../../../server/teacher";

/**
 * Does something with what is in a request, if it comes from a teacher. The proxy has checked the
 * login already, and this makes sure that it did. An error means that nobody knows how it went.
 */
export async function answerTeacher<Asked>(
  what: string,
  request: Request,
  read: (request: Request) => Promise<Asked | null>,
  work: (teacherId: TeacherId, asked: Asked) => Promise<string | number | boolean | object | null>,
): Promise<Response> {
  try {
    const teacherId = await teacherFrom(request.headers);
    if (teacherId === null) return Response.json(null, { status: 401 });
    const asked = await read(request);
    if (!asked) return Response.json(null, { status: 400 });
    const answer = await inTime(work(teacherId, asked));
    return Response.json(answer, { status: answer ? 200 : 409 });
  } catch (error) {
    logFailure(what, error);
    return Response.json(null, { status: 503 });
  }
}
