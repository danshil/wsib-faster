export default function errorCheck(e: unknown) {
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
