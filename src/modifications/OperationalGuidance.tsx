type GuidanceStep = { title: string; text: string }

type Props = { steps: GuidanceStep[]; important: string }

export function OperationalGuidance({ steps, important }: Props) {
  return <section className="operational-guidance" role="note" aria-label="Como funciona a regularização?"><div className="operational-guidance-heading"><span className="operational-guidance-icon" aria-hidden="true">i</span><h4>Como funciona a regularização?</h4></div><ol>{steps.map((step, index) => <li key={step.title}><span className="operational-guidance-number">{index + 1}</span><div><strong>{step.title}</strong><p>{step.text}</p></div></li>)}</ol><div className="operational-guidance-important"><strong>Importante</strong><p>{important}</p></div></section>
}
