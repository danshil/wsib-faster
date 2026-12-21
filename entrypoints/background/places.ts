import {
  parseAddress,
  type Address,
  type AddressComponent,
  type AddressRequest,
  type AddressResult,
  type AddressSuggestion,
} from "@/shared/address";
import { storageConfig } from "@/shared/storage";

/**
 * Google's Places API (New), for employer addresses only. The only requests
 * WSIB Faster makes outside the browser. Never log what is sent or received.
 */
const API = "https://places.googleapis.com/v1/places";
const TIMEOUT_MS = 5000;

async function request<T>(
  path: string,
  fieldMask: string,
  body?: unknown
): Promise<AddressResult<T>> {
  const key = await storageConfig.googlePlacesKey.getValue();
  if (!key) return { ok: false, reason: "noKey" };

  try {
    const response = await fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": fieldMask,
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return { ok: true, value: (await response.json()) as T };

    const denied =
      response.status === 401 ||
      response.status === 403 ||
      // Google answers 400 when the key itself is wrong.
      (await response.text()).includes("API_KEY_INVALID");
    return { ok: false, reason: denied ? "denied" : "unavailable" };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

interface AutocompleteResponse {
  suggestions?: {
    placePrediction?: {
      placeId?: string;
      structuredFormat?: {
        mainText?: { text?: string };
        secondaryText?: { text?: string };
      };
    };
  }[];
}

/** Canadian addresses and businesses that match what was typed. */
export async function suggestAddresses(
  input: string,
  session: string
): Promise<AddressResult<AddressSuggestion[]>> {
  const result = await request<AutocompleteResponse>(
    ":autocomplete",
    "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat",
    {
      input,
      sessionToken: session,
      includedRegionCodes: ["ca"],
      languageCode: "en",
    }
  );
  if (!result.ok) return result;

  return {
    ok: true,
    value: (result.value.suggestions ?? []).flatMap(({ placePrediction }) => {
      const main = placePrediction?.structuredFormat?.mainText?.text;
      if (!placePrediction?.placeId || !main) return [];
      return {
        placeId: placePrediction.placeId,
        main,
        secondary: placePrediction.structuredFormat?.secondaryText?.text ?? "",
      };
    }),
  };
}

/** The full address of a suggestion. Ends the billing session. */
export async function addressDetails(
  placeId: string,
  session: string
): Promise<AddressResult<Address>> {
  const query = new URLSearchParams({
    languageCode: "en",
    sessionToken: session,
  });
  const result = await request<{ addressComponents?: AddressComponent[] }>(
    `/${encodeURIComponent(placeId)}?${query}`,
    "addressComponents"
  );
  if (!result.ok) return result;
  return {
    ok: true,
    value: parseAddress(result.value.addressComponents ?? []),
  };
}

export function answerAddressRequest(message: AddressRequest) {
  return message.type === "suggestAddresses"
    ? suggestAddresses(message.input, message.session)
    : addressDetails(message.placeId, message.session);
}
