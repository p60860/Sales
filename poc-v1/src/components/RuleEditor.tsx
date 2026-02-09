"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type ConditionRow = {
  field: string;
  op: string;
  value: string;
};

type ActionRow = {
  app: "hubspot" | "slack";
  type: string;
  map: Record<string, string>;
};

type Rule = {
  id?: string;
  name: string;
  enabled: boolean;
  sourceApp: string;
  targetApp: string;
  conditionsJson: { all?: ConditionRow[] };
  actionsJson: Record<string, ActionRow[]>;
};

const emptyCondition = (): ConditionRow => ({
  field: "email.subject",
  op: "containsAny",
  value: "",
});

const emptyAction = (app: "hubspot" | "slack"): ActionRow => ({
  app,
  type: app === "hubspot" ? "upsertContact" : "postMessage",
  map: {},
});

export function RuleEditor({ ruleId }: { ruleId?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(Boolean(ruleId));
  const [name, setName] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [targetApp, setTargetApp] = useState<"hubspot" | "slack">("hubspot");
  const [conditions, setConditions] = useState<ConditionRow[]>([emptyCondition()]);
  const [actions, setActions] = useState<ActionRow[]>([emptyAction("hubspot")]);

  const load = async () => {
    if (!ruleId) return;
    setLoading(true);
    const response = await fetch(`/api/rules/${ruleId}`);
    const data: Rule = await response.json();
    setName(data.name);
    setEnabled(data.enabled);
    setTargetApp((data.targetApp as "hubspot" | "slack") ?? "hubspot");
    setConditions((data.conditionsJson?.all as ConditionRow[]) ?? [emptyCondition()]);
    const actionRows: ActionRow[] = [];
    Object.entries(data.actionsJson ?? {}).forEach(([app, list]) => {
      (list as ActionRow[]).forEach((item) => actionRows.push({ ...item, app: app as "hubspot" | "slack" }));
    });
    setActions(actionRows.length ? actionRows : [emptyAction("hubspot")]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [ruleId]);

  const addCondition = () => setConditions([...conditions, emptyCondition()]);
  const removeCondition = (index: number) =>
    setConditions(conditions.filter((_, i) => i !== index));

  const addAction = (app: "hubspot" | "slack") =>
    setActions([...actions, emptyAction(app)]);

  const removeAction = (index: number) =>
    setActions(actions.filter((_, i) => i !== index));

  const updateActionMap = (index: number, key: string, value: string) => {
    const next = [...actions];
    next[index] = {
      ...next[index],
      map: { ...next[index].map, [key]: value },
    };
    setActions(next);
  };

  const buildConditionsJson = () => {
    const all = conditions
      .filter((cond) => cond.field && cond.op)
      .map((cond) => {
        let value: unknown = cond.value;
        if (["containsAny", "notIn", "in"].includes(cond.op)) {
          value = cond.value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
        }
        if (["exists", "notEmpty"].includes(cond.op)) {
          value = undefined;
        }
        return { field: cond.field, op: cond.op, value };
      });
    return { all };
  };

  const buildActionsJson = () => {
    const grouped: Record<string, ActionRow[]> = {};
    actions.forEach((action) => {
      if (!grouped[action.app]) grouped[action.app] = [];
      grouped[action.app].push({ type: action.type, map: action.map } as ActionRow);
    });
    return grouped;
  };

  const save = async () => {
    const payload = {
      name,
      enabled,
      sourceApp: "gmail",
      targetApp,
      conditionsJson: buildConditionsJson(),
      actionsJson: buildActionsJson(),
    };
    if (ruleId) {
      await fetch(`/api/rules/${ruleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    router.push("/rules");
  };

  if (loading) {
    return <div className="card">Chargement…</div>;
  }

  return (
    <div className="card">
      <h2>{ruleId ? "Modifier la règle" : "Nouvelle règle"}</h2>
      <div className="grid grid-2" style={{ marginTop: 12 }}>
        <div>
          <label className="muted">Nom</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="muted">Target app</label>
          <select
            className="select"
            value={targetApp}
            onChange={(e) => setTargetApp(e.target.value as "hubspot" | "slack")}
          >
            <option value="hubspot">hubspot</option>
            <option value="slack">slack</option>
          </select>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Conditions (AND)</h3>
        {conditions.map((cond, index) => (
          <div className="grid grid-2" key={`cond-${index}`} style={{ marginTop: 8 }}>
            <input
              className="input"
              placeholder="email.subject"
              value={cond.field}
              onChange={(e) => {
                const next = [...conditions];
                next[index].field = e.target.value;
                setConditions(next);
              }}
            />
            <select
              className="select"
              value={cond.op}
              onChange={(e) => {
                const next = [...conditions];
                next[index].op = e.target.value;
                setConditions(next);
              }}
            >
              <option value="containsAny">containsAny</option>
              <option value="notIn">notIn</option>
              <option value="in">in</option>
              <option value="equals">equals</option>
              <option value="exists">exists</option>
              <option value="notEmpty">notEmpty</option>
            </select>
            <input
              className="input"
              placeholder="demo, pricing"
              value={cond.value}
              onChange={(e) => {
                const next = [...conditions];
                next[index].value = e.target.value;
                setConditions(next);
              }}
            />
            <button className="btn" onClick={() => removeCondition(index)}>
              Supprimer
            </button>
          </div>
        ))}
        <button className="btn" style={{ marginTop: 8 }} onClick={addCondition}>
          Ajouter condition
        </button>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Actions</h3>
        {actions.map((action, index) => (
          <div className="card" key={`action-${index}`}>
            <div className="grid grid-2">
              <select
                className="select"
                value={action.app}
                onChange={(e) => {
                  const next = [...actions];
                  next[index].app = e.target.value as "hubspot" | "slack";
                  setActions(next);
                }}
              >
                <option value="hubspot">hubspot</option>
                <option value="slack">slack</option>
              </select>
              <select
                className="select"
                value={action.type}
                onChange={(e) => {
                  const next = [...actions];
                  next[index].type = e.target.value;
                  setActions(next);
                }}
              >
                <option value="upsertContact">upsertContact</option>
                <option value="createTask">createTask</option>
                <option value="postMessage">postMessage</option>
              </select>
            </div>
            <div className="grid grid-2" style={{ marginTop: 10 }}>
              <input
                className="input"
                placeholder="email / channel"
                value={action.map.email ?? action.map.channel ?? ""}
                onChange={(e) => updateActionMap(index, action.type === "postMessage" ? "channel" : "email", e.target.value)}
              />
              <input
                className="input"
                placeholder="title / text"
                value={action.map.title ?? action.map.text ?? ""}
                onChange={(e) => updateActionMap(index, action.type === "postMessage" ? "text" : "title", e.target.value)}
              />
              {action.type === "upsertContact" && (
                <>
                  <input
                    className="input"
                    placeholder="firstname"
                    value={action.map.firstname ?? ""}
                    onChange={(e) => updateActionMap(index, "firstname", e.target.value)}
                  />
                  <input
                    className="input"
                    placeholder="lastname"
                    value={action.map.lastname ?? ""}
                    onChange={(e) => updateActionMap(index, "lastname", e.target.value)}
                  />
                </>
              )}
              {action.type === "createTask" && (
                <input
                  className="input"
                  placeholder="due (ex: {{nowPlusDays(1)}})"
                  value={action.map.due ?? ""}
                  onChange={(e) => updateActionMap(index, "due", e.target.value)}
                />
              )}
            </div>
            <button className="btn" style={{ marginTop: 8 }} onClick={() => removeAction(index)}>
              Supprimer action
            </button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <button className="btn" onClick={() => addAction("hubspot")}>
            Ajouter action HubSpot
          </button>
          <button className="btn" onClick={() => addAction("slack")}>
            Ajouter action Slack
          </button>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <label className="muted">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            style={{ marginRight: 8 }}
          />
          Règle active
        </label>
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="btn btn--primary" onClick={save}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}
