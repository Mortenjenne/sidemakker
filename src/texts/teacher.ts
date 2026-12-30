import { daTeacher } from "./da-teacher";

export { texts } from "./index";

/** The texts on the teacher's page. Nothing that students see may import them. */
export const teacherTexts: typeof daTeacher = daTeacher;
