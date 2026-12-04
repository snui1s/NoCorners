export async function getJson(path: string): Promise<unknown> {
  const response = await fetch(path);
  return response.json();
}
