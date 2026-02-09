"use client";

import { useEffect, useState } from "react";

type Run = {
  id: string;
  status: string;
  createdAt: string;
  inputJson: unknown;
  outputJson: unknown;
  rule: { id: string; name: string };
};

export function RunList() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const response = await fetch("/api/runs");
      const data = await response.json();
      setRuns(data);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return <div className="card">Chargement…</div>;
  }

  return (
    <div className="card">
      <h2>Dernières exécutions</h2>
      {runs.length === 0 ? (
        <p className="muted">Aucune exécution pour le moment.</p>
      ) : (
        <div className="grid" style={{ marginTop: 12 }}>
          {runs.map((run) => (
            <div className="card" key={run.id}>
              <strong>{run.rule?.name ?? "Règle"}</strong>
              <div className="muted">{new Date(run.createdAt).toLocaleString()}</div>
              <div className="muted">Status: {run.status}</div>
              <details style={{ marginTop: 8 }}>
                <summary>Détails</summary>
                <pre className="muted" style={{ whiteSpace: "pre-wrap" }}>
                  {JSON.stringify({ input: run.inputJson, output: run.outputJson }, null, 2)}
                </pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
