/**
 * Ensures that a caught value is an Error object.
 *
 * In `catch` blocks, the caught exception is of type `unknown`. This utility
 * function checks if the caught value is already an `Error` instance. If so,
 * it returns it directly. Otherwise, it creates a new `Error` object,
 * attempting to serialize the unknown value to a JSON string for a more
 * informative error message.
 * @param e The value caught in a try-catch block.
 * @returns An `Error` object.
 */
export default function errorCheck(e: unknown): Error {
  if (e instanceof Error) {
    return e;
  } else {
    try {
      return new Error(JSON.stringify(e, null, 2));
    } catch {
      return new Error(String(e));
    }
  }
}
