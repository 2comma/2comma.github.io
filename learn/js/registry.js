/** Course plug-in point. A new course adds a module here and a page that sets data-course. */
import * as mathK from "./curriculum.js";

export const registry = {
  "math-k": mathK,
};

export function getCourse(id) {
  const found = registry[id];
  if (!found) throw new Error("Unknown course");
  return found;
}
