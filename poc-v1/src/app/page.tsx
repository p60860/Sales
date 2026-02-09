export default function Home() {
  return (
    <main>
      <div className="container">
        <div className="card">
          <h1>n8n-Sales Rules — POC</h1>
          <p className="muted">
            Règles métier pour relier Gmail → HubSpot → Slack via n8n.
          </p>
        </div>
        <div className="grid grid-2">
          <div className="card">
            <h2>Règles</h2>
            <p className="muted">
              Créer et activer des règles simples basées sur les emails Gmail.
            </p>
          </div>
          <div className="card">
            <h2>Exécutions</h2>
            <p className="muted">
              Suivre les derniers runs et les actions renvoyées à n8n.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
