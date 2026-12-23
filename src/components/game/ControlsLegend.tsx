const ROWS: [string, string, string, string][] = [
  ["Muovi", "A / D", "← / →", "Stick o croce"],
  ["Salta", "W", "↑", "Su"],
  ["Abbassati", "S", "↓", "Giù"],
  ["Attacco leggero", "F", "J", "✕ / □  ·  A / X"],
  ["Attacco pesante", "G", "K", "○ / △  ·  B / Y"],
  ["Mossa speciale", "H", "L", "R1 / R2  ·  RB / RT"],
  ["Parata", "Shift sinistro", "Shift destro", "L1 / L2  ·  LB / LT"],
  ["Pausa", "Esc o P", "Esc o P", "Options / Start"],
];

export function ControlsLegend() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead>
          <tr className="font-display text-xs uppercase tracking-widest text-gold">
            <th className="py-2 pr-3 font-semibold">Azione</th>
            <th className="py-2 pr-3 font-semibold">Giocatore 1</th>
            <th className="py-2 pr-3 font-semibold">Giocatore 2</th>
            <th className="py-2 font-semibold">Controller</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r[0]} className="border-t border-border">
              <td className="py-1.5 pr-3 text-muted-foreground">{r[0]}</td>
              <td className="py-1.5 pr-3">{r[1]}</td>
              <td className="py-1.5 pr-3">{r[2]}</td>
              <td className="py-1.5">{r[3]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
