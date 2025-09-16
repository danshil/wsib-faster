import { ProfileMap, Provider, Location } from "@/assets/types";

export function isProfileMap<T extends Provider | Location>(
  object: ProfileMap<T>
): object is ProfileMap<T> {
  return (
    typeof object === "object" &&
    object !== null &&
    Object.keys(object).length > 0
  );
}
