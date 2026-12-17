import database from "infra/database";
import { NotFoundError, ValidationError } from "infra/errors";
import {
  findProfilePhotos,
  setCoverPhoto,
  setProfilePhoto,
} from "models/profile-media";
import { addMember } from "models/circle";
import orchestrator from "tests/orchestrator";

let ana: Awaited<ReturnType<typeof orchestrator.createUser>>;
let bia: typeof ana;

beforeEach(async () => {
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  ana = await orchestrator.createUser({ email: "ana@quintal.local" });
  bia = await orchestrator.createUser({ email: "bia@quintal.local" });
});

async function media(
  ownerId: string,
  purpose: "moment" | "avatar" | "cover",
  status: "ready" | "pending" = "ready",
): Promise<string> {
  const ready = status === "ready";
  const result = await database.query({
    text: `INSERT INTO media (owner_id, purpose, status, content_type,
                              size_bytes, width, height, placeholder, alt)
           VALUES ($1, $2, $3, 'image/jpeg', 1000, $4, $5, $6, 'Eu')
           RETURNING id`,
    values: [
      ownerId,
      purpose,
      status,
      ready ? 800 : null,
      ready ? 800 : null,
      ready ? "data:image/webp;base64,AAAA" : null,
    ],
  });
  return result.rows[0].id;
}

test("sets the avatar and the cover, and findProfilePhotos returns them", async () => {
  const avatar = await media(ana.id, "avatar");
  const cover = await media(ana.id, "cover");
  await setProfilePhoto(ana, avatar);
  await setCoverPhoto(ana, cover);
  expect(await findProfilePhotos(ana, ana.id)).toEqual({
    avatar: {
      mediaId: avatar,
      src: `/api/v1/media/${avatar}/md`,
      fullSrc: `/api/v1/media/${avatar}/lg`,
      width: 800,
      height: 800,
      placeholder: "data:image/webp;base64,AAAA",
      alt: "Eu",
    },
    cover: expect.objectContaining({ mediaId: cover }),
  });
});

test("no photo set gives nulls", async () => {
  expect(await findProfilePhotos(ana, ana.id)).toEqual({
    avatar: null,
    cover: null,
  });
});

test("rejects media of someone else, of another purpose, pending or invalid", async () => {
  const others = await media(bia.id, "avatar");
  const moment = await media(ana.id, "moment");
  const cover = await media(ana.id, "cover");
  const pending = await media(ana.id, "avatar", "pending");
  for (const id of [others, moment, cover, pending, "nao-e-id"]) {
    await expect(setProfilePhoto(ana, id)).rejects.toThrow(
      new ValidationError({ message: "Foto inválida." }),
    );
  }
  await expect(
    setCoverPhoto(ana, await media(ana.id, "avatar")),
  ).rejects.toThrow(ValidationError);
  expect((await findProfilePhotos(ana, ana.id)).avatar).toBeNull();
});

test("replacing leaves the old media loose, and null removes", async () => {
  const first = await media(ana.id, "avatar");
  const second = await media(ana.id, "avatar");
  await setProfilePhoto(ana, first);
  await setProfilePhoto(ana, second);
  expect((await findProfilePhotos(ana, ana.id)).avatar?.mediaId).toBe(second);
  const loose = await database.query({
    text: "SELECT 1 FROM media WHERE id = $1",
    values: [first],
  });
  expect(loose.rowCount).toBe(1);
  await setProfilePhoto(ana, null);
  expect((await findProfilePhotos(ana, ana.id)).avatar).toBeNull();
});

test("the circle sees the photos; an open deletion request hides them again", async () => {
  const avatar = await media(ana.id, "avatar");
  await setProfilePhoto(ana, avatar);
  await addMember(ana, bia.id);
  expect((await findProfilePhotos(bia, ana.id)).avatar?.mediaId).toBe(avatar);
  const cris = await orchestrator.createUser({ email: "cris@quintal.local" });
  await expect(findProfilePhotos(cris, ana.id)).rejects.toThrow(NotFoundError);
  await database.query(
    `INSERT INTO deletion_requests (user_id, scheduled_for)
     VALUES ($1, now() + interval '30 days')`,
    [ana.id],
  );
  await expect(findProfilePhotos(bia, ana.id)).rejects.toThrow(NotFoundError);
  expect((await findProfilePhotos(ana, ana.id)).avatar?.mediaId).toBe(avatar);
});

test("someone else's profile is a NotFoundError", async () => {
  await setProfilePhoto(bia, await media(bia.id, "avatar"));
  await expect(findProfilePhotos(ana, bia.id)).rejects.toThrow(NotFoundError);
  await expect(findProfilePhotos(ana, "ninguem")).rejects.toThrow(
    NotFoundError,
  );
});
