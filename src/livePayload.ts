// Defense in depth only. The RPC must withhold results at the source.
const base = new Set([
  "version",
  "positionScoring",
  "topic",
  "seconds",
  "total",
  "code",
  "host",
  "players",
  "round",
  "stage",
  "expires",
  "opens",
  "deadline",
  "closeAt",
  "now",
  "pt",
  "en",
  "options",
  "answered",
]);
const player = new Set(["seat", "name", "avatar_id", "mine", "online"]);
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
export function safeSnapshot(value: unknown) {
  if (
    !record(value) ||
    !Array.isArray(value.players) ||
    value.players.length > 6 ||
    !value.players.every(record)
  )
    return false;
  if (value.closed)
    return (
      typeof value.closed === "string" &&
      Number.isInteger(value.correct) &&
      Number(value.correct) >= 0 &&
      Number(value.correct) < 4
    );
  return (
    Object.keys(value).every((k) => base.has(k)) &&
    value.players.every((p) => Object.keys(p).every((k) => player.has(k)))
  );
}
