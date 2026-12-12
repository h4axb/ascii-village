// Craft Lab: the note shown when a wish named a franchise or brand.
// The object is made generic: no signature features, no name.
export function RefNote({ reference, generic, css }: { reference: string; generic?: string; css: Record<string, React.CSSProperties> }) {
  return (
    <div style={{ ...css.small, background: '#fdf3e2', border: '1px solid #f3c76b', borderRadius: 8, padding: '5px 10px', margin: '0 0 8px', color: '#7a5a2a' }}>
      Bezug entfernt: <b>{reference}</b> → {generic ? `allgemein „${generic}“` : 'allgemeines Objekt'}, ohne Erkennungsmerkmale und Namen.
    </div>
  );
}
