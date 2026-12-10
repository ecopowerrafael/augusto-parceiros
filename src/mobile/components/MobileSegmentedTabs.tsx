export function MobileSegmentedTabs<T extends string>({ items, value, onChange }: { items: Array<{ id: T; label: string; badge?: number }>; value: T; onChange: (value: T) => void }) {
  return <nav className="m-segmented-tabs" aria-label="Seções do pedido" role="tablist">{items.map((item) => <button key={item.id} type="button" role="tab" aria-selected={value === item.id} className={value === item.id ? 'is-active' : ''} onClick={() => onChange(item.id)}>{item.label}{item.badge ? <span>{item.badge}</span> : null}</button>)}</nav>
}
