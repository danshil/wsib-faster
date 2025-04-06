export function capitalizeFirstLetter(inputString: string): string {
  if (typeof inputString !== "string") {
    throw new Error("Input must be a string");
  }

  const words = inputString.split(/([\s-])/);
  const capitalizedWords = words.map((word, index) => {
    if (index === 0 || words[index - 1].match(/[\s-]/)) {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }
    return word.toLowerCase();
  });
  return capitalizedWords.join("");
}
