// Every call to the backend goes through this module.
const BASE_URL = import.meta.env.VITE_API_URL;

async function getJson(path: string): Promise<unknown> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) throw new Error(`${path} failed with ${response.status}`);
  return response.json();
}

export type Document = { id: number; title: string };

function isDocument(value: unknown): value is Document {
  return typeof value === "object" && value !== null && "id" in value && "title" in value;
}

export async function listDocuments(): Promise<Document[]> {
  const body = await getJson("/documents");
  if (!Array.isArray(body) || !body.every(isDocument)) throw new Error("/documents did not return a list of documents");
  return body;
}
