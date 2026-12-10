import { getStorage } from "infra/storage";
import { storageOrigin } from "infra/storage/origin";

const r2 = {
  STORAGE_DRIVER: "r2",
  R2_PHOTOS_ENDPOINT: "https://conta.r2.cloudflarestorage.com",
  R2_PHOTOS_BUCKET: "fotos",
  R2_PHOTOS_ACCESS_KEY_ID: "id-de-teste",
  R2_PHOTOS_SECRET_ACCESS_KEY: "segredo-de-teste",
};

test("no R2, a origem do endpoint, a mesma do driver", () => {
  expect(storageOrigin(r2)).toBe("https://conta.r2.cloudflarestorage.com");
  expect(storageOrigin(r2)).toBe(getStorage(r2).origin());
});

test("só a origem, mesmo com barra ou caminho colado no fim", () => {
  expect(
    storageOrigin({ ...r2, R2_PHOTOS_ENDPOINT: `${r2.R2_PHOTOS_ENDPOINT}/` }),
  ).toBe("https://conta.r2.cloudflarestorage.com");
  expect(
    storageOrigin({
      ...r2,
      R2_PHOTOS_ENDPOINT: `${r2.R2_PHOTOS_ENDPOINT}/fotos`,
    }),
  ).toBe("https://conta.r2.cloudflarestorage.com");
});

test("nunca lança: driver local, variável faltando ou URL inválida dão null", () => {
  expect(storageOrigin({ STORAGE_DRIVER: "local" })).toBeNull();
  expect(storageOrigin({})).toBeNull();
  expect(storageOrigin({ STORAGE_DRIVER: "r2" })).toBeNull();
  expect(
    storageOrigin({ ...r2, R2_PHOTOS_ENDPOINT: "não é uma url" }),
  ).toBeNull();
  expect(
    storageOrigin({ ...r2, R2_PHOTOS_ENDPOINT: "http://conta.example" }),
  ).toBeNull();
  expect(
    storageOrigin({ ...r2, R2_PHOTOS_ENDPOINT: "https://a b" }),
  ).toBeNull();
});
