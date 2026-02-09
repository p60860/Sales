"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Rule = {
  id: string;
  name: string;
  enabled: boolean;
  targetApp: string;
  sourceApp: string;
  createdAt: string;
};

export function RuleList() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const response = await fetch("/api/rules");
    const data = await response.json();
    setRules(data);
    setLoading(false);
  };

  const toggle = async (rule: Rule) => {
    await fetch(`/api/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    load();
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="card">Chargement…</div>;
  }

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Règles</h2>
        <Link className="btn btn--primary" href="/rules/new">
          Nouvelle règle
        </Link>
      </div>
      {rules.length === 0 ? (
        <p className="muted">Aucune règle pour le moment.</p>
      ) : (
        <div className="grid" style={{ marginTop: 12 }}>
          {rules.map((rule) => (
            <div className="card" key={rule.id}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <strong>{rule.name}</strong>
                  <div className="muted">
                    {rule.sourceApp} → {rule.targetApp}
                  </div>
                </div>
                <button className="btn" onClick={() => toggle(rule)}>
                  {rule.enabled ? "Désactiver" : "Activer"}
                </button>
              </div>
              <div style={{ marginTop: 10 }}>
                <Link className="btn" href={`/rules/${rule.id}`}>
                  Modifier
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
