export default function capitalizeFirstLetter(
  string: string,
): string | undefined {
  return string?.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}
