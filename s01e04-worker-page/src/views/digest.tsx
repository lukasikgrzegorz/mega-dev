import type { NightDigest } from '../digest/types.js';

export function Digest({ night, digest }: { night: string; digest: NightDigest | null }) {
  return (
    <>
      <h1>Morning digest · {night}</h1>
      {digest === null ? (
        <p>Night not found.</p>
      ) : (
        <>
          {digest.badLines > 0 && <p class="warn">Malformed lines: {digest.badLines}</p>}
          {digest.rows.length === 0 ? (
            <p class="mute">nothing ran</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Runs</th>
                  <th scope="col">Retries</th>
                  <th scope="col">Last status</th>
                  <th scope="col">Last error</th>
                  <th scope="col">First time</th>
                  <th scope="col">Last time</th>
                </tr>
              </thead>
              <tbody>
                {digest.rows.map((row) => (
                  <tr>
                    <th scope="row">{row.job}</th>
                    <td>{row.owner ?? '—'}</td>
                    <td>{row.runs}</td>
                    <td class={row.retries >= 3 ? 'warn' : undefined}>{row.retries}</td>
                    <td class={row.failed ? 'warn' : undefined}>
                      {row.lastStatus}
                      {row.failed && row.lastStatus !== 'fail' && ' (earlier failure)'}
                    </td>
                    <td>{row.lastError ?? '—'}</td>
                    <td>{row.firstAt}</td>
                    <td>{row.lastAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </>
  );
}
