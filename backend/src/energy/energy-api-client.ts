import type { GenerationResponse } from "./energy.types.js";

export default async function getGenerationData(
  from: string,
  to: string,
): Promise<GenerationResponse> {
  const response = await fetch(
    `https://api.carbonintensity.org.uk/generation/${from}/${to}`,
  );

  if (!response.ok) {
    throw new Error(`Carbon Intensity API error: ${response.status}`);
  }

  const data: GenerationResponse =
    (await response.json()) as GenerationResponse;

  return data;
}
