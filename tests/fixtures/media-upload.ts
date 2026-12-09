/** Sobe uma foto de ponta a ponta (ticket, PUT direto, conclusão) pela API. */
const ORIGIN = "http://localhost:3000";

type Ticket = {
  id: string;
  uploadUrl: string;
  headers: Record<string, string>;
};

const post = (path: string, body: unknown, cookie: string) =>
  fetch(`${ORIGIN}${path}`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      cookie,
    },
    body: JSON.stringify(body),
  });

/** Pede o ticket e sobe o bruto, sem concluir (a foto fica `pending`). */
export async function uploadRaw(
  cookie: string,
  bytes: Uint8Array,
  purpose = "moment",
): Promise<string> {
  const asked = await post(
    "/api/v1/media/uploads",
    { purpose, type: "image/jpeg", size: bytes.byteLength },
    cookie,
  );
  if (asked.status !== 201) throw new Error(`ticket: ${asked.status}`);
  const ticket = (await asked.json()) as Ticket;
  const put = await fetch(ticket.uploadUrl, {
    method: "PUT",
    headers: ticket.headers,
    body: Buffer.from(bytes),
  });
  if (put.status !== 200) throw new Error(`put: ${put.status}`);
  return ticket.id;
}

/** Sobe e conclui: devolve o id de uma foto `ready`. */
export async function uploadPhoto(
  cookie: string,
  bytes: Uint8Array,
  purpose = "moment",
): Promise<string> {
  const id = await uploadRaw(cookie, bytes, purpose);
  const done = await post(`/api/v1/media/uploads/${id}/complete`, {}, cookie);
  if (done.status !== 200) throw new Error(`complete: ${done.status}`);
  return id;
}
