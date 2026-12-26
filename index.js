/**
 * Host half of the todo-queue bundle.
 *
 * The queue itself lives in the browser (localStorage) and the panel is rendered
 * by `client.js`; sending a task reuses the shipped `session.prompt` Remote, so
 * the Host half only has to exist for the bundle row.
 */
export function apply() {}
