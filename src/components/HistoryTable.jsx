import { relativeTime } from '../lib/stats.js';

export default function HistoryTable({ history, limit }) {
  const rows = limit ? history.slice(0, limit) : history;
  if (!rows.length) {
    return <div className="empty">No runs recorded yet. Protect some data and it will show up here.</div>;
  }
  return (
    <table>
      <thead>
        <tr>
          <th>When</th>
          <th>Identity</th>
          <th>Threshold</th>
          <th>Detected</th>
          <th>Protected preview</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((h) => (
          <tr key={h.id}>
            <td className="note" style={{ whiteSpace: 'nowrap' }}>{relativeTime(h.at)}</td>
            <td>{h.userName}</td>
            <td className="mono">{h.threshold.toFixed(2)}</td>
            <td className="mono">{h.aboveThreshold} of {h.total}</td>
            <td className="mono"><span className="val" style={{ maxWidth: 380 }} title={h.preview}>{h.preview}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
