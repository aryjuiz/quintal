import { query } from "infra/database";

export async function GET(): Promise<Response> {
  const [version, maxConnections, openedConnections] = await Promise.all([
    query<{ server_version: string }>("SHOW server_version;"),
    query<{ max_connections: string }>("SHOW max_connections;"),
    query<{ count: number }>(
      "SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname = current_database();",
    ),
  ]);

  return Response.json(
    {
      updated_at: new Date().toISOString(),
      dependencies: {
        database: {
          version: version.rows[0].server_version,
          max_connections: Number(maxConnections.rows[0].max_connections),
          opened_connections: openedConnections.rows[0].count,
        },
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
