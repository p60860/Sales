import { RuleEditor } from "@/components/RuleEditor";

export default function RuleEditPage({ params }: { params: { id: string } }) {
  return (
    <main>
      <div className="container">
        <RuleEditor ruleId={params.id} />
      </div>
    </main>
  );
}
