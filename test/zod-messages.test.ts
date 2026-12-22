import { expect, it } from "vitest";
import { ProviderSchema } from "@/shared/schemas";
import "@/shared/zod-messages";

it("the settings pages get Zod's full messages, which zod/mini leaves out", () => {
  const { error } = ProviderSchema.safeParse({});
  expect(error!.issues[0]!.message).toBe(
    "Invalid input: expected string, received undefined"
  );
});
