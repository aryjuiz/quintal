# Fase 3: fotos e lugar — plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** fotos (e, se aprovado, vídeos curtos) no momento, foto de perfil e capa guardadas no R2 privado sem EXIF nem GPS, e lugar escolhido à mão com a precisão que a pessoa define.

**Arquitetura:** o navegador sobe o arquivo direto ao R2 por URL pré-assinada; o Quintal baixa, aplica `rotate()`, tira os metadados, grava as variantes e apaga o bruto. Toda foto é pedida por uma rota estável do Quintal (`/api/v1/media/<id>/<variante>`), que confere a regra de visibilidade a cada pedido e responde com um redirecionamento para uma URL assinada curta do R2. O lugar vem do Photon por um proxy no servidor, filtrado pela precisão escolhida antes da busca.

**Stack:** Next.js 16 (route handlers), `pg` + SQL, `sharp` (processamento), `aws4fetch` (assinatura S3 v4 para o R2), `heic-to` (HEIC no navegador), Photon (`photon.komoot.io`), `ffmpeg-static` (só na tarefa de vídeo).

**Spec:** `docs/superpowers/specs/2026-12-03-quintal-design.md` (fotos, lugar, mídia privada) e o roteiro `docs/superpowers/plans/2026-12-09-roteiro-beta.md` (fase 3).

## Decisões da pessoa dona (09/12/2026)

- **Qualidade primeiro.** A foto chega ao R2 na resolução da câmera (iPhone de 24 ou 48 MP); o Quintal guarda um original limpo nessa resolução, além das variantes de tela. A privacidade vai até a regra do produto (nada servido com EXIF ou GPS), sem reduzir a foto no navegador.
- **Até 4 itens por momento** (fotos e vídeos somados).
- **Precisões de lugar:** cidade, bairro e ponto (um lugar com nome, nunca endereço com número). Padrão: cidade.
- **Vídeos curtos** entram no escopo (Tarefa 13), com limites a confirmar.
- **A confirmar no formulário de aprovação:** quanto tempo a URL assinada vale e os limites de vídeo.

## Onde este plano se afasta da spec (e por quê)

- **Processamento na hora, não em `after()`.** A rota que encerra o upload processa e responde com a foto pronta: dois estados (`pending`, `ready`) em vez de uma fila e um "processando" na tela. Uma foto de 48 MP leva poucos segundos; a rota tem `maxDuration = 60`.
- **Rota estável + redirecionamento** em vez de URL assinada impressa na página: a permissão é conferida a cada carregamento (perder acesso vale na hora) e uma imagem carregada tarde (`loading="lazy"`) nunca encontra uma URL vencida. A URL do R2 ainda é assinada, curta e com `Cache-Control: private, no-store`.
- **Prévia borrada como `data:` WebP de 16 px** em vez de blurhash: o mesmo efeito, sem decodificar nada no cliente (`placeholder` do `next/image`; a CSP já aceita `data:`).
- **Original limpo guardado.** O arquivo bruto (com GPS) é apagado logo depois do processamento, e uma regra de ciclo de vida no bucket apaga qualquer bruto que sobrar em 1 dia.

## Restrições globais

- `MEDIA_PER_MOMENT = 4`, em `lib/media.ts`.
- Fotos aceitas: `image/jpeg`, `image/png`, `image/webp` e HEIC/HEIF convertido no navegador para JPEG (qualidade 0,95, resolução inteira). Arquivo de até **40 MB** (`PHOTO_MAX_BYTES`); até 50 megapixels decodificados (`limitInputPixels`).
- Variantes (`MediaVariant`): `sm` 480 px, `md` 1280 px e `lg` 2560 px no maior lado, em WebP (qualidade 80, 82 e 85), nunca ampliando; `original` na resolução recebida, JPEG qualidade 92 (`mozjpeg`). Todas com o perfil de cor mantido (`keepIccProfile()`, o P3 do iPhone) e sem EXIF, XMP nem IPTC. PNG com transparência é achatado sobre branco.
- Chaves no bucket: `raw/<ownerId>/<mediaId>` (bruto, apagado depois de processar) e `media/<ownerId>/<mediaId>/<variante>.<ext>`.
- URL assinada do R2: `SIGNED_URL_SECONDS` (decisão pendente, recomendado 300) com `response-cache-control=private, no-store`. A rota do Quintal responde `302` com `Cache-Control: private, no-store`.
- Leitura de mídia passa por `visibleMediaSql` (Tarefa 5), que usa `visibleMomentSql` para fotos de momento. Quem não pode ver recebe 404, nunca 403.
- Precisões de lugar (`PlacePrecision`): `city`, `district`, `point`, rótulos "Cidade", "Bairro" e "Ponto". O lugar nunca vem do aparelho: a `Permissions-Policy` continua com `geolocation=()`.
- Logs sem nome de arquivo, termo de busca, texto, e-mail ou id; só o evento e o motivo.
- Variáveis novas: `STORAGE_DRIVER` (`r2` ou `local`), `R2_PHOTOS_ENDPOINT` (`https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, sem caminho), `R2_PHOTOS_BUCKET`, `R2_PHOTOS_ACCESS_KEY_ID`, `R2_PHOTOS_SECRET_ACCESS_KEY`. Em dev e teste, `STORAGE_DRIVER=local` e `STORAGE_LOCAL_SECRET` no `.env.development`.
- Interface em pt-BR, sem caixa alta, sem "·", sem contagem; tokens de `design/tokens.css`; alvos de 44 px.

## Foco de revisão

1. **HEIC no Chrome do computador** (sem decodificador nativo): o arquivo é convertido no navegador, e uma falha vira mensagem ("Não conseguimos abrir essa foto. Tente exportar como JPEG."), nunca um envio quebrado. Teste na Tarefa 7.
2. **Foto em retrato do iPhone** (EXIF `Orientation` 6 ou 8): servida de pé em todas as variantes. Teste na Tarefa 3.
3. **Upload abandonado** (a pessoa escolhe a foto e não guarda o momento, ou tira a foto antes de guardar): o objeto some do R2 em até 1 dia. Teste na Tarefa 12.
4. **Acesso perdido no meio da sessão** (momento apagado depois de a página carregar): o próximo pedido da foto dá 404. Teste na Tarefa 5.
5. **Foto de outra pessoa num formulário forjado** (`media` com o id de uma foto alheia): recusada como inexistente, sem revelar que existe. Teste na Tarefa 6.

## Como a fase 1 liga a visibilidade depois

- **Fotos de momento** já seguem `visibleMomentSql`: quando a fase 1 abrir o predicado para o círculo, as fotos vão junto, sem mudar nada aqui. Nenhuma consulta de mídia de momento usa `author_id = viewer`.
- **Foto de perfil e capa** seguem `visibleProfileMediaSql(alias, viewerParam)` em `models/media/visibility.ts`, que hoje é só `alias.id = viewerParam` (o dono). A fase 1 troca o corpo dessa função pelo seu predicado de perfil (ou a move para `models/authorization/`), e o teste "estranho não vê a foto de perfil" continua valendo.
- **Estantes** (`listShelfPhotos`) são sempre do próprio viewer, como `listShelfDiscs`.

## Os PRs

| PR  | Branch                      | Tarefas | Depende de |
| --- | --------------------------- | ------- | ---------- |
| A   | `claude/fase3-fotos-base`   | 1 a 5   | main       |
| B   | `claude/fase3-foto-momento` | 6 e 7   | A          |
| C   | `claude/fase3-perfil-varal` | 8       | A          |
| D   | `claude/fase3-lugar`        | 9 e 10  | main       |
| E   | `claude/fase3-export-fotos` | 11 e 12 | B, C e D   |
| F   | `claude/fase3-videos`       | 13      | B          |

Um PR que depende de outro ainda aberto nasce com a base no branch dele; o GitHub passa a base para a `main` quando o de baixo entra. Antes de cada merge, confira o carimbo das migrações (obstáculo 47).

**Testes:** `npx jest --runInBand <arquivo>` para unitários e para os de model (pegue a trava do obstáculo 35 antes dos de integração). Os de rota HTTP precisam do `next dev` na porta 3000: rode `npm test` inteiro, com a trava.

---

### Tarefa 1: armazenamento (local e R2)

**Arquivos:**

- Criar: `infra/storage/index.ts`, `infra/storage/local.ts`, `infra/storage/r2.ts`, `app/api/v1/dev/storage/[...key]/route.ts`
- Modificar: `package.json` (`aws4fetch`), `.env.development`, `.gitignore` e `eslint.config.mjs` (`.storage/`)
- Testes: `tests/unit/infra/storage-r2.test.ts`, `tests/integration/infra/storage-local.test.ts`

**Interfaces:**

- Produz, em `infra/storage/index.ts`:

  ```ts
  export type Storage = {
    put(key: string, body: Uint8Array, contentType: string): Promise<void>;
    get(key: string): Promise<Uint8Array | null>;
    head(key: string): Promise<{ size: number; contentType: string } | null>;
    delete(keys: string[]): Promise<void>; // ignora chave que não existe
    deletePrefix(prefix: string): Promise<number>;
    presignPut(
      key: string,
      opts: { contentType: string; size: number; expiresIn: number },
    ): Promise<string>;
    presignGet(
      key: string,
      opts: { expiresIn: number; contentType: string },
    ): Promise<string>;
    origin(): string | null; // origem a liberar na CSP; null no local (mesma origem)
  };
  export function getStorage(): Storage;
  ```

- [ ] **Teste do R2 (unitário, `fetch` falso):** `presignPut` devolve URL em `R2_PHOTOS_ENDPOINT/<bucket>/<key>` com `X-Amz-Expires` igual a `expiresIn` e `X-Amz-SignedHeaders` contendo `content-length;content-type;host`; `presignGet` leva `response-cache-control=private%2C%20no-store`; `delete` com 1.200 chaves faz dois `POST ?delete` (lotes de 1.000); `getStorage()` sem `R2_PHOTOS_*` e com `STORAGE_DRIVER=r2` lança erro dizendo qual variável falta (sem o valor).
- [ ] **Teste do local (integração, pela rota):** `presignPut` + `fetch(url, { method: "PUT" })` grava; `presignGet` + `fetch` devolve os mesmos bytes com `Cache-Control: private, no-store`; assinatura alterada ou vencida dá 404; `deletePrefix("media/u1/")` apaga só aquele prefixo.
- [ ] Rodar e ver falhar.
- [ ] **Implementar.** `r2.ts` com `AwsClient` do `aws4fetch` (`service: "s3"`, `region: "auto"`, caminho no estilo `endpoint/bucket/key`, `signQuery: true` nas pré-assinadas). `local.ts` grava em `<raiz>/.storage/<key>` e assina com HMAC-SHA256 de `método|key|exp` usando `STORAGE_LOCAL_SECRET`. A rota de dev responde 404 se `STORAGE_DRIVER !== "local"` ou `NODE_ENV === "production"`, recusa `..` na chave e confere o `Content-Length` do PUT contra o assinado.
- [ ] Rodar e ver passar; Prettier, ESLint e typecheck.
- [ ] Commit: `feat: armazenamento de mídia no R2 com driver local para dev`

### Tarefa 2: tabelas de mídia

**Arquivos:**

- Criar: `infra/migrations/<carimbo>_media.sql` (com `npm run migrations:create -- media`)
- Teste: `tests/integration/models/media-schema.test.ts`

**Interfaces:**

- Produz as tabelas:
  - `media`: `id uuid PK`, `owner_id text NOT NULL REFERENCES users ON DELETE CASCADE`, `purpose text CHECK IN ('moment','avatar','cover')`, `kind text CHECK IN ('photo','video') DEFAULT 'photo'`, `status text CHECK IN ('pending','ready')`, `content_type text`, `size_bytes bigint CHECK (size_bytes > 0)`, `width int`, `height int`, `duration_ms int`, `placeholder text CHECK (char_length(placeholder) <= 2000)`, `alt text CHECK (char_length(alt) <= 500)`, `created_at`, `ready_at`. CHECK: `status = 'ready'` exige `width`, `height` e `placeholder`. Índice `(owner_id, status, created_at)`.
  - `moment_media`: `moment_id uuid REFERENCES moments ON DELETE CASCADE`, `media_id uuid UNIQUE REFERENCES media ON DELETE CASCADE`, `position smallint CHECK (position BETWEEN 0 AND 3)`, `PRIMARY KEY (moment_id, position)` como `DEFERRABLE INITIALLY DEFERRED` (reordenar numa transação).
  - `users.avatar_media_id` e `users.cover_media_id`: `uuid REFERENCES media ON DELETE SET NULL`.

- [ ] **Teste:** inserir `media` `ready` sem `placeholder` falha; uma mídia em dois momentos falha (`UNIQUE`); posição 4 falha; apagar o momento apaga o vínculo e mantém a `media` (quem a apaga é a limpeza da Tarefa 12); apagar o usuário apaga a `media`.
- [ ] Rodar e ver falhar; escrever a migração (com `-- Down Migration`); rodar e ver passar.
- [ ] Commit: `feat: tabelas media e moment_media`

### Tarefa 3: processamento da foto

**Arquivos:**

- Criar: `lib/media.ts` (constantes e tipos puros), `infra/media/process-photo.ts`
- Modificar: `package.json` (`sharp`, mesma versão que o `next` usa)
- Testes: `tests/unit/infra/process-photo.test.ts`, `tests/fixtures/photos.ts` (gera as imagens de teste com o próprio `sharp`)

**Interfaces:**

- Produz, em `lib/media.ts`: `MEDIA_PER_MOMENT = 4`, `PHOTO_MAX_BYTES = 40 * 1024 * 1024`, `PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const`, `type MediaVariant = "sm" | "md" | "lg" | "original"`, `VARIANT_SIZES = { sm: 480, md: 1280, lg: 2560 }`, `type MediaPurpose = "moment" | "avatar" | "cover"`.
- Produz, em `infra/media/process-photo.ts`:
  ```ts
  export type ProcessedPhoto = {
    width: number;
    height: number; // do original, já de pé
    placeholder: string; // "data:image/webp;base64,..."
    files: {
      variant: MediaVariant;
      bytes: Uint8Array;
      contentType: string;
      ext: "webp" | "jpg";
    }[];
  };
  export async function processPhoto(
    input: Uint8Array,
  ): Promise<ProcessedPhoto>; // ValidationError se não for foto
  ```
- Produz, em `tests/fixtures/photos.ts`: `photoWithGps(opts?: { orientation?: 1 | 6 | 8; width?: number; height?: number }): Promise<Buffer>` (JPEG com EXIF `IFD3` de GPS via `withExif`), `pngWithAlpha()`, e `hasPrivateMetadata(bytes: Uint8Array): Promise<boolean>` (verdadeiro se `sharp().metadata()` trouxer `exif`, `xmp` ou `iptc`, ou se os bytes contiverem `Exif\0\0` ou `GPS`).

- [ ] **Testes:**
  - `photoWithGps()` → nenhum arquivo de `processPhoto` tem metadado privado (`hasPrivateMetadata` falso nos quatro), e a própria fixture tem (prova do teste).
  - `photoWithGps({ orientation: 6, width: 600, height: 400 })` → `width: 400, height: 600`, e cada variante é mais alta que larga.
  - Foto de 6000 × 4000 → `sm` com 480 no maior lado, `md` 1280, `lg` 2560, `original` 6000 × 4000. Foto de 800 × 600 → nenhuma variante passa de 800.
  - `pngWithAlpha()` → `original` é JPEG e o pixel transparente vira branco.
  - `placeholder` começa com `data:image/webp;base64,` e tem menos de 2.000 caracteres.
  - Bytes que não são imagem, GIF animado e imagem acima de 50 MP → `ValidationError` "Não conseguimos ler essa foto.".
- [ ] Rodar e ver falhar.
- [ ] **Implementar** com `sharp(input, { limitInputPixels: 50_000_000, failOn: "error" })`, `.rotate()`, `.keepIccProfile()`, `.flatten({ background: "#fff" })` só quando há alfa, `resize({ width, height, fit: "inside", withoutEnlargement: true })`; formatos aceitos na entrada: `jpeg`, `png`, `webp`, `heif` (o `heif` sem HEVC que o `sharp` lê).
- [ ] Rodar e ver passar; Prettier, ESLint e typecheck.
- [ ] Commit: `feat: processamento de foto sem EXIF e GPS, com variantes e prévia`

### Tarefa 4: upload de foto (API)

**Arquivos:**

- Criar: `models/media.ts`, `app/api/v1/media/uploads/route.ts`, `app/api/v1/media/uploads/[id]/complete/route.ts`
- Teste: `tests/integration/api/v1/media/uploads.test.ts`

**Interfaces:**

- Consome: `getStorage()` (Tarefa 1), `processPhoto` e as constantes de `lib/media.ts` (Tarefa 3), `consumeRateLimit` (`models/rate-limit`).
- Produz, em `models/media.ts`:
  ```ts
  export type UploadTicket = {
    id: string;
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: Date;
  };
  export type ReadyMedia = {
    id: string;
    kind: "photo" | "video";
    width: number;
    height: number;
    placeholder: string;
    alt: string | null;
  };
  export async function createUpload(
    viewer: Viewer,
    input: { purpose: MediaPurpose; type: string; size: number },
  ): Promise<UploadTicket>;
  export async function completeUpload(
    viewer: Viewer,
    id: string,
  ): Promise<ReadyMedia>;
  export function mediaPath(id: string, variant: MediaVariant): string; // "/api/v1/media/<id>/<variante>"
  ```
- Rotas: `POST /api/v1/media/uploads` com `{ purpose, type, size }` → `201 { id, uploadUrl, headers, expiresAt }`; `POST /api/v1/media/uploads/<id>/complete` → `200 ReadyMedia`. Ambas com `Cache-Control: private, no-store` e 401 sem sessão ou sem consentimento (como `app/api/v1/music/search/route.ts`).

- [ ] **Testes** (o fluxo inteiro: pedir, `PUT` na URL devolvida com `photoWithGps()`, completar):
  - O dono completa e recebe `width`, `height` e `placeholder`; o objeto `raw/...` não existe mais e os quatro `media/...` existem.
  - Outra pessoa completando o mesmo id → 404; id que não existe → 404; completar duas vezes → a segunda devolve o mesmo `ReadyMedia`, sem reprocessar.
  - `type: "image/gif"` → 400; `size` acima de 40 MB → 400; arquivo enviado maior que o declarado → 400 na conclusão e o bruto apagado.
  - Bytes que não são imagem → 422 "Não conseguimos ler essa foto." e a linha `pending` apagada.
  - 61º pedido em uma hora → 429; mais de 20 `pending` da mesma pessoa → 429.
  - Sem sessão → 401.
- [ ] Rodar e ver falhar.
- [ ] **Implementar.** O ticket assina `Content-Type` e `Content-Length` e vale 10 min. A conclusão: `SELECT … FOR UPDATE` do `pending` do viewer, `head` (tamanho e tipo conferem), `get`, `processPhoto`, `put` das variantes, `delete` do bruto, `UPDATE … status = 'ready'`. `export const maxDuration = 60` na rota de conclusão. Limite com `consumeRateLimit("media:" + viewer.id, { windowSeconds: 3600, max: 60 })`.
- [ ] Rodar com `npm test` (trava do obstáculo 35) e ver passar.
- [ ] Commit: `feat: upload de foto por URL pré-assinada e processamento na conclusão`

### Tarefa 5: servir a foto conferindo quem vê

**Arquivos:**

- Criar: `models/media/visibility.ts`, `app/api/v1/media/[id]/[variant]/route.ts`
- Modificar: `models/media.ts`
- Teste: `tests/integration/api/v1/media/serve.test.ts`

**Interfaces:**

- Consome: `visibleMomentSql` (`models/authorization/moments`), `getStorage().presignGet`.
- Produz, em `models/media/visibility.ts`:
  ```ts
  // Mídia `alias` visível ao `viewerParam`: pronta E (de um momento visível OU foto/capa de um perfil visível OU própria e ainda solta).
  export function visibleMediaSql(alias: string, viewerParam: string): string;
  // Hoje só o dono; a fase 1 troca pelo predicado de perfil (ver "Como a fase 1 liga").
  export function visibleProfileMediaSql(
    userAlias: string,
    viewerParam: string,
  ): string;
  ```
- Produz, em `models/media.ts`: `export async function signedMediaUrl(viewer: Viewer, id: string, variant: MediaVariant): Promise<string>` (lança `NotFoundError`).
- Rota: `GET /api/v1/media/<id>/<variante>` → `302 Location: <URL assinada>` com `Cache-Control: private, no-store`; variante desconhecida, id inválido ou sem permissão → 404 com o mesmo corpo.

- [ ] **Testes:**
  - Dono, foto solta (ainda no composer) → 302; seguindo o redirecionamento, 200 com `Cache-Control: private, no-store`.
  - **"Nenhuma imagem servida tem GPS":** para as quatro variantes de uma foto subida com `photoWithGps({ orientation: 6 })`, seguir o 302 e conferir `hasPrivateMetadata(bytes) === false`.
  - Outra pessoa logada → 404 em todas as variantes; sem sessão → 404 (não 401: a URL não revela que a foto existe).
  - Foto ligada a um momento depois apagado (`deleteMoment`) → 404 para o dono também.
  - Foto `pending` → 404.
  - Foto de perfil de outra pessoa → 404 (o caso que a fase 1 vai mudar).
- [ ] Rodar e ver falhar; implementar; rodar com `npm test` e ver passar.
- [ ] Commit: `feat: rota de foto com permissão a cada pedido e URL assinada curta`

**Fim do PR A.** Antes de abrir: o guia do bucket (seção "Guia do bucket" abaixo) e uma conferência manual no preview, subindo uma foto de iPhone pela API com `curl` e baixando a variante `original`.

### Tarefa 6: fotos no momento (model)

**Arquivos:**

- Criar: `models/moment-media.ts`
- Modificar: `models/moment-data.ts` (tipo `MomentMedia`, `Moment.media`, `MomentInput.media`, subconsulta em `COLUMNS`), `models/moment.ts` (uma chamada em `createMoment` e em `updateLocked`), `models/moment-form.ts` (campo `media`)
- Teste: `tests/integration/models/moment-media.test.ts`

**Interfaces:**

- Consome: `media`, `moment_media` (Tarefa 2), `mediaPath` (Tarefa 4).
- Produz:
  ```ts
  export type MomentMedia = {
    id: string;
    kind: "photo" | "video";
    width: number;
    height: number;
    placeholder: string;
    alt: string | null;
  };
  // Moment ganha `media: MomentMedia[]` (na ordem), MomentInput ganha `media?: { id: string; alt?: string | null }[]`
  export async function setMomentMedia(
    client: PoolClient,
    viewer: Viewer,
    momentId: string,
    items: { id: string; alt?: string | null }[],
  ): Promise<void>;
  ```
- O formulário manda o campo oculto `media` com JSON `[{ "id": "...", "alt": "..." }]`: ausente mantém, `"[]"` tira todas.

- [ ] **Testes:**
  - Criar com duas fotos `ready` do viewer → `moment.media` na ordem enviada, com `alt`.
  - Cinco fotos → `ValidationError` "Cabem até 4 fotos num momento.".
  - Id de foto de outra pessoa, `pending`, ou já em outro momento → `ValidationError` "Foto inválida." (a mesma mensagem nos três).
  - Editar trocando a ordem e tirando uma → nova ordem; a tirada fica solta (a limpeza da Tarefa 12 apaga).
  - Editar sem o campo `media` mantém as fotos.
  - `alt` com mais de 500 caracteres → `ValidationError`.
  - `listDiary` e `findMomentForViewer` trazem `media`; um momento apagado não aparece para ninguém (já garantido por `visibleMomentSql`).
- [ ] Rodar e ver falhar; implementar (`setMomentMedia` apaga os vínculos do momento e insere de novo, conferindo dono, `ready`, `purpose = 'moment'` e que a mídia não está em outro momento); rodar e ver passar.
- [ ] Commit: `feat: fotos no momento, até quatro, na ordem escolhida`

### Tarefa 7: anexar e mostrar fotos

**Arquivos:**

- Criar: `components/composer/PhotoPicker.tsx`, `components/composer/photo.module.css`, `lib/photo-upload.ts` (funções puras do cliente), `components/composer/upload-photo.ts` (fluxo com `fetch`)
- Modificar: `components/composer/Composer.tsx` (o mínimo: `"foto"` em `available`, o `<PhotoPicker>` e o estado das fotos), `components/entry/Entry.tsx` (`entryFromMoment` leva `media` para `photos`), `components/entry/PhotoStrip.tsx` (`unoptimized`, `placeholder`, largura e altura), `lib/security-headers.ts` e `proxy.ts` (origem do armazenamento em `img-src`, `connect-src` e `media-src`; `'wasm-unsafe-eval'` em `script-src` para o `heic-to`), `package.json` (`heic-to`)
- Testes: `tests/unit/lib/photo-upload.test.ts`, `tests/unit/lib/security-headers.test.ts` (estender), capturas

**Interfaces:**

- Produz, em `lib/photo-upload.ts`:
  ```ts
  export type PickedProblem = "type" | "size" | "count";
  export function needsHeicConversion(file: {
    type: string;
    name: string;
  }): boolean; // image/heic, image/heif, ou .heic/.heif com type vazio
  export function checkPickedFiles(
    files: { type: string; name: string; size: number }[],
    already: number,
  ): { ok: File[]; problem: PickedProblem | null };
  export const PICKED_MESSAGES: Record<PickedProblem, string>;
  ```
- `buildContentSecurityPolicy(nonce, { isDev, storageOrigin })`: `storageOrigin` (de `getStorage().origin()`) entra em `img-src`, `connect-src` e `media-src` quando não é null.
- `Photo` do `Entry` ganha `width`, `height` e `placeholder`.

- [ ] **Testes unitários:** `needsHeicConversion` para `image/heic`, `IMG_0001.HEIC` com `type` vazio e `image/jpeg` (falso); `checkPickedFiles` recusa GIF ("Use fotos em JPEG, PNG, WebP ou HEIC."), 41 MB ("Essa foto passou de 40 MB."), e a quinta ("Cabem até 4 fotos num momento."), aceitando as que cabem; a CSP com `storageOrigin` tem a origem nos três lugares e sem ela fica igual à de hoje.
- [ ] Rodar e ver falhar; implementar.
- [ ] **PhotoPicker:** botão "Fotos" (cor do cômodo foto) abre o seletor `accept="image/*,.heic,.heif"` com `multiple`; HEIC passa por `heic-to` (importação dinâmica, JPEG 0,95); cada foto sobe com o fluxo da Tarefa 4 e aparece em miniatura (`blob:` local) com estado "enviando" e, pronta, um campo "Descrição da foto" (alt, opcional, com o texto padrão "Foto" na leitura de tela) e um botão "Tirar" de 44 px; o campo oculto `media` leva o JSON; "Guardar" fica desabilitado enquanto alguma foto está subindo. Erro de rede: "A foto não subiu. Tente de novo.". Nada de arrastar para reordenar nesta fase: a ordem é a da escolha.
- [ ] Rodar os unitários; `npm test` com a trava; Prettier, ESLint e typecheck.
- [ ] **Capturas** com `playwright-cli` em 1280, 1024, 390 e 320, claro e escuro: composer com 0, 1 e 4 fotos (uma em retrato), e o diário com o momento guardado. Uma foto HEIC de verdade passa pelo Chrome.
- [ ] Commit: `feat: anexar fotos no composer e mostrar no diário`

**Fim do PR B.**

### Tarefa 8: foto de perfil, capa e fotos do Varal

**Arquivos:**

- Criar: `models/profile-media.ts`, `models/shelf-photos.ts`, `app/api/v1/me/photo/route.ts`, `app/api/v1/me/cover/route.ts`
- Teste: `tests/integration/models/profile-media.test.ts`, `tests/integration/models/shelf-photos.test.ts`

**Interfaces:**

- Produz:
  ```ts
  export type PhotoRef = {
    mediaId: string;
    src: string;
    fullSrc: string;
    width: number;
    height: number;
    placeholder: string;
    alt: string | null;
  }; // src = md, fullSrc = lg
  export async function findProfilePhotos(
    viewer: Viewer,
    ownerId: string,
  ): Promise<{ avatar: PhotoRef | null; cover: PhotoRef | null }>; // NotFoundError se o perfil não é visível
  export async function setProfilePhoto(
    viewer: Viewer,
    mediaId: string | null,
  ): Promise<void>;
  export async function setCoverPhoto(
    viewer: Viewer,
    mediaId: string | null,
  ): Promise<void>;

  export type ShelfPhoto = PhotoRef & {
    momentId: string;
    occurredAt: Date;
    occurredPrecision: Precision;
    occurredTz: string;
    place: string | null;
    body: string;
  };
  export async function listShelfPhotos(
    viewer: Viewer,
    options?: { limit?: number },
  ): Promise<ShelfPhoto[]>; // só as do viewer, mais novas primeiro, limite 24 (máx. 60)
  ```
- Rotas: `PUT /api/v1/me/photo` e `PUT /api/v1/me/cover` com `{ mediaId: string | null }` → 204.

- [ ] **Testes:** definir a foto de perfil com uma mídia `purpose = 'avatar'` do viewer funciona e `findProfilePhotos(viewer, viewer.id)` devolve; mídia de outra pessoa ou `purpose = 'moment'` → `ValidationError` "Foto inválida."; trocar a foto deixa a antiga solta (para a limpeza) e `null` tira; `findProfilePhotos` de outra pessoa → `NotFoundError`; `listShelfPhotos` traz só fotos (não vídeos) dos momentos vivos do viewer, nunca de outra pessoa, na ordem de `occurred_at DESC`, com o rótulo de lugar quando houver (depois da Tarefa 10; antes, `null`).
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Commit: `feat: foto de perfil, capa e fotos para o Varal`
- [ ] **Avisar a sessão-mãe** com os nomes e tipos acima (a fase 4 desenha `/eu`, o perfil e o Varal com eles).

**Fim do PR C.**

### Tarefa 9: busca de lugares (Photon)

**Arquivos:**

- Criar: `infra/migrations/<carimbo>_places.sql`, `lib/place.ts`, `infra/places/photon.ts`, `models/place.ts`, `app/api/v1/places/search/route.ts`, `tests/fixtures/photon/*.json` (respostas reais gravadas uma vez, sem nada pessoal)
- Modificar: `infra/providers/fetch-json.ts` (`"photon"` em `Provider`)
- Teste: `tests/unit/infra/photon.test.ts`, `tests/integration/models/place-search.test.ts`

**Interfaces:**

- Tabela `places`: `id uuid PK`, `provider text CHECK IN ('photon')`, `osm_type char(1) CHECK IN ('N','W','R')`, `osm_id bigint`, `precision text CHECK IN ('city','district','point')`, `name text (1..200)`, `district text`, `city text`, `state text`, `country_code char(2)`, `lat numeric(8,5)`, `lon numeric(8,5)`, `fetched_at`, `UNIQUE (osm_type, osm_id)`. Catálogo público, como `taste_items`: nenhum dado da pessoa.
- Produz, em `lib/place.ts`: `type PlacePrecision = "city" | "district" | "point"`, `PLACE_PRECISIONS`, `PRECISION_LABELS = { city: "Cidade", district: "Bairro", point: "Ponto" }`, `DEFAULT_PLACE_PRECISION = "city"`, `type Place = { id: string; precision: PlacePrecision; name: string; district: string | null; city: string | null; state: string | null; countryCode: string | null }`, `placeLabel(place: Place): string` ("Paraty"; "Lapa, Rio de Janeiro"; "Café Girondino, Belo Horizonte").
- Produz, em `models/place.ts`: `searchPlaces(viewer: Viewer, q: string, precision: PlacePrecision): Promise<Place[]>` (até 8; grava os resultados em `places` e devolve com `id`).
- Rota: `POST /api/v1/places/search` com `{ q, precision }` (termo no corpo, nunca na URL) → `{ results: Place[] }`, `Cache-Control: private, no-store`.

- [ ] **Testes** (`fetch` falso com as fixtures):
  - `city` pede `layer=city`; `district` pede `layer=district&layer=locality`; `point` descarta resultado sem `name`, com `housenumber`, ou de `osm_key` `place`, `highway` e `building` sem nome.
  - Termo com menos de 2 caracteres → `[]` sem chamar o Photon; mais de 100 → `ValidationError`.
  - A mesma busca duas vezes em 10 min chama o Photon uma vez (cache em memória, como `models/taste-search.ts`); 31ª busca no minuto → `RateLimitError`.
  - Photon fora do ar → `ServiceError` "A busca de lugares está indisponível agora."; o log tem o provedor e o motivo, nunca o termo.
  - Nomes NFD viram NFC (obstáculo 37).
- [ ] Antes do código: uma busca real de cada precisão com `curl` para gravar as fixtures e confirmar as camadas do Photon (anote no `CLAUDE.md` o que diferir deste plano).
- [ ] Rodar e ver falhar; implementar (`lang=default`, `limit=12` antes do filtro, User-Agent do `fetch-json`); rodar e ver passar.
- [ ] Commit: `feat: busca de lugares pelo Photon com precisão escolhida`

### Tarefa 10: lugar no momento

**Arquivos:**

- Criar: `infra/migrations/<carimbo>_moment-place.sql`, `components/composer/PlacePicker.tsx`, `components/composer/place.module.css`
- Modificar: `models/moment-data.ts` (`Moment.place`, `MomentInput.place`, `COLUMNS`), `models/moment.ts` (colunas no `INSERT` e no `UPDATE`), `models/moment-form.ts` (campo `place`), `components/composer/Composer.tsx` (o `<PlacePicker>`), `components/entry/Entry.tsx` (`place: placeLabel(...)`)
- Teste: `tests/integration/models/moment-place.test.ts`, capturas

**Interfaces:**

- Migração: `moments.place_id uuid REFERENCES places`, `moments.place_precision text CHECK IN ('city','district','point')`, CHECK `(place_id IS NULL) = (place_precision IS NULL)`.
- `MomentInput.place?: { placeId: string } | null` (ausente mantém, `null` tira); `Moment.place: Place | null`. A precisão gravada é a do lugar escolhido.
- Campo oculto `place` com `{ "placeId": "..." }` ou vazio.

- [ ] **Testes:** criar com lugar → `moment.place` com o rótulo certo; `placeId` que não existe → `ValidationError` "Lugar inválido."; editar sem o campo mantém, com vazio tira; o export e a busca não quebram com lugar (`npm test` inteiro).
- [ ] Rodar e ver falhar; implementar o model; rodar e ver passar.
- [ ] **PlacePicker:** botão de lugar (ícone `MapPin`), painel com a precisão (três botões de rádio, "Cidade" marcado), campo de busca com espera de 300 ms, lista de até 8 resultados, a linha "Dados © colaboradores do OpenStreetMap" com link, e o lugar escolhido como chip com "Tirar". Nenhum botão de "usar minha localização".
- [ ] **Capturas** em 1280, 390 e 320, claro e escuro; em 320, um nome longo no chip e na linha do registro.
- [ ] Commit: `feat: lugar no momento, escolhido à mão com precisão`

**Fim do PR D.**

### Tarefa 11: export com fotos e lugar

**Arquivos:**

- Modificar: `models/export.ts` (dividir antes de passar de 300 linhas: `models/export-media.ts`)
- Teste: `tests/integration/models/export.test.ts` (estender)

**Interfaces:**

- No ZIP: `fotos/AAAA/MM/<dia>-<hora>-<início do id do momento>-<n>.jpg` (a variante `original`), `perfil/foto.jpg` e `perfil/capa.jpg`. No `quintal.json`: `momentos[].fotos: [{ arquivo, descricao }]`, `momentos[].lugar: { nome, bairro, cidade, estado, pais, precisao } | null`, `conta.foto` e `conta.capa` (caminho ou null). Front matter do Markdown: `lugar: "..."` e `fotos: [...]`. `LEIA-ME.txt` explica as pastas novas.
- `buildExport` usa `getStorage().get` e o `zip` assíncrono do `fflate` (as fotos não cabem no `zipSync` com folga).

- [ ] **Teste:** momento com duas fotos e lugar → o ZIP tem os dois arquivos, `hasPrivateMetadata` falso nos dois, e o JSON aponta para eles; momento apagado não exporta foto; foto solta (não guardada) não exporta.
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Commit: `feat: exportação com fotos, perfil e lugar`

### Tarefa 12: exclusão e limpeza das fotos

**Arquivos:**

- Modificar: `models/account-deletion.ts` (`runDueDeletions` apaga `media/<id>/` e `raw/<id>/` antes de apagar o usuário), `app/api/v1/cron/daily/route.ts` (chama `purgeOrphanMedia`)
- Criar: `models/media-cleanup.ts`
- Teste: `tests/integration/models/media-cleanup.test.ts`, `tests/integration/models/account-deletion.test.ts` (estender)

**Interfaces:**

- Produz: `purgeOrphanMedia(now?: Date): Promise<number>` apaga do banco e do armazenamento toda mídia com mais de 24 h que é `pending`, ou de momento solta (sem vínculo), ou de perfil que não é mais a foto nem a capa de ninguém.

- [ ] **Testes:** conta excluída → nenhum objeto sob `media/<id>/` nem `raw/<id>/`; falha do armazenamento → a transação volta e a conta fica para o próximo dia (nada some pela metade); foto solta de 25 h some, de 23 h fica; foto de momento apagado de vez (`purgeDeletedMoments`) some no mesmo dia; foto de perfil trocada some; o JSON do cron ganha `purged_media`.
- [ ] Rodar e ver falhar; implementar (apagar no armazenamento antes do `COMMIT`; apagar chave que não existe não é erro); rodar e ver passar.
- [ ] Commit: `feat: exclusão de conta e limpeza diária apagam as fotos`

**Fim do PR E.** Atualizar a `/privacidade` (Cloudflare R2 guarda as fotos; o Photon e o OSM recebem o termo da busca de lugar, sem saber quem busca) é tarefa da fase 0: avisar a sessão-mãe.

### Tarefa 13: vídeos curtos (depende da aprovação dos limites)

**Arquivos:**

- Criar: `infra/media/process-video.ts`
- Modificar: `lib/media.ts` (`VIDEO_TYPES = ["video/mp4", "video/quicktime"]`, `VIDEO_MAX_BYTES`, `VIDEO_MAX_SECONDS`), `models/media.ts` (`createUpload` aceita `kind: "video"`), `next.config.ts` (`outputFileTracingIncludes` com o binário do `ffmpeg-static` na rota de conclusão), `components/composer/PhotoPicker.tsx` (aceita vídeo), `components/entry/PhotoStrip.tsx` (vídeo com pôster e `<video controls preload="none">`), `package.json` (`ffmpeg-static`)
- Teste: `tests/unit/infra/process-video.test.ts`, `tests/fixtures/videos.ts` (gera um `.mov` de 2 s com `©xyz` e `com.apple.quicktime.location.ISO6709` pelo próprio `ffmpeg`)

**Interfaces:**

- `processVideo(path: string): Promise<{ width; height; durationMs; placeholder; files }>`: remuxa sem recodificar (`-map 0:v:0 -map 0:a:0? -c copy -map_metadata -1 -map_chapters -1 -movflags +faststart`, MP4), gera o pôster (um quadro em JPEG, passando pelo `processPhoto` para as variantes `sm`, `md` e `lg`) e recusa vídeo acima do limite de duração.
- Variantes de vídeo: `video` (o MP4 limpo) e as três do pôster.

- [ ] **Testes:** o MP4 servido não tem `location`, `©xyz` nem faixa de dados (`ffprobe -show_format -show_streams`); o pôster não tem EXIF; vídeo acima do limite → `ValidationError` "Use vídeos de até N segundos."; vídeo de 2 s passa e conta no limite de 4 itens.
- [ ] Rodar e ver falhar; implementar; rodar e ver passar.
- [ ] Capturas com um vídeo de iPhone (HEVC) no Safari e no Chrome; anotar no `CLAUDE.md` se algum navegador não tocar HEVC.
- [ ] Commit: `feat: vídeos curtos no momento, sem metadados de lugar`

**Fim do PR F.**

---

## Guia do bucket (pessoa dona, quando o PR A estiver pronto)

O agente não cria nada e nunca pede o segredo no chat. Passo a passo no painel da Cloudflare:

1. R2 → Create bucket: `quintal-fotos` (produção) e `quintal-fotos-preview` (previews). Sem domínio público, sem acesso público.
2. Em cada bucket, Settings → CORS: origem do Quintal (`https://quintal-xi.vercel.app` e o domínio novo) em produção, `*` no preview; métodos `PUT` e `GET`; cabeçalhos `Content-Type`.
3. Em cada bucket, Settings → Object lifecycle rules: apagar objetos com prefixo `raw/` depois de 1 dia.
4. R2 → Manage API tokens → Create token: "Object Read & Write", restrito ao bucket do ambiente (um token por bucket), separado do token do backup.
5. Na Vercel, por ambiente: `STORAGE_DRIVER=r2`, `R2_PHOTOS_ENDPOINT`, `R2_PHOTOS_BUCKET`, `R2_PHOTOS_ACCESS_KEY_ID`, `R2_PHOTOS_SECRET_ACCESS_KEY` (Production com o bucket de produção, Preview com o de preview).

Custo: uma foto de 24 MP ocupa uns 8 a 10 MB com as variantes; os 10 GB grátis do R2 guardam cerca de mil fotos, e o R2 não cobra saída.
