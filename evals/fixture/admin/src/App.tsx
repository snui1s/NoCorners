import { Suspense, use } from "react";

import { listDocuments } from "./lib/api-client";

const documents = listDocuments();

function DocumentCount() {
  return <p>{use(documents).length}</p>;
}

export function App() {
  return (
    <main>
      <h1>Admin</h1>
      <section aria-labelledby="documents-heading">
        <h2 id="documents-heading">Documents</h2>
        <Suspense fallback={<p>Loading…</p>}>
          <DocumentCount />
        </Suspense>
      </section>
    </main>
  );
}
