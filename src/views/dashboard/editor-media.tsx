import type { MediaRow, PageMedia, TrackRow } from "../../modules/media/media.repository";
import type { PersonRow } from "../../modules/pages/page-content.repository";
import { ActionForm, Button, Card, FileField, Form, HiddenField, Select, Stack, type Option } from "../ui";

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

type Allowance = { used: number; max: number; hasMusic: boolean };

function Thumb({ base, photo, label }: { base: string; photo: MediaRow; label: string }) {
  return (
    <figure class="flex min-w-0 flex-col gap-2">
      <img src={`/media/${photo.storageKey}`} alt={label} class="aspect-square w-full rounded-box object-cover" loading="lazy" />
      <ActionForm action={`${base}/media/${photo.id}/delete`}>
        <Button variant="danger">Hapus</Button>
      </ActionForm>
    </figure>
  );
}

function Upload({ base, kind, label, personId }: { base: string; kind: string; label: string; personId?: number }) {
  return (
    <Form action={`${base}/media`} multipart>
      <HiddenField name="kind" value={kind} />
      {personId !== undefined && <HiddenField name="personId" value={personId} />}
      <FileField label={label} name="file" accept={IMAGE_ACCEPT} />
      <Button variant="secondary">Unggah</Button>
    </Form>
  );
}

type PhotosProps = { base: string; media: PageMedia; people: PersonRow[]; allowance: Allowance; isCard: boolean };

/** F-22: cover, one photo per person and a gallery, within the plan's photo count. */
export function PhotosSection({ base, media, people, allowance, isCard }: PhotosProps) {
  const cover = media.photos.find((photo) => photo.kind === "cover");
  const gallery = media.photos.filter((photo) => photo.kind === "gallery");
  const canAdd = allowance.used < allowance.max;
  return (
    <section id="foto" class="flex flex-col gap-3">
      <h2 class="text-lg font-semibold">Foto</h2>
      <p class="text-sm opacity-70">
        {allowance.max === 0
          ? "Paket ini belum termasuk foto. Pilih paket berbayar untuk menambah foto."
          : `${allowance.used} dari ${allowance.max} foto terpakai. JPG, PNG, atau WebP, maksimal 5 MB.`}
      </p>
      {allowance.max > 0 && (
        <Card>
          <Stack>
            <h3 class="font-medium">Sampul</h3>
            {cover && <Thumb base={base} photo={cover} label="Foto sampul" />}
            {(cover || canAdd) && <Upload base={base} kind="cover" label={cover ? "Ganti foto sampul" : "Foto sampul"} />}
          </Stack>
          {!isCard &&
            people.map((person) => {
              const photo = media.photos.find((item) => item.personId === person.id);
              return (
                <Stack>
                  <h3 class="font-medium [overflow-wrap:anywhere]">{person.fullName}</h3>
                  {photo && <Thumb base={base} photo={photo} label={person.fullName} />}
                  {(photo || canAdd) && <Upload base={base} kind="person" personId={person.id} label={photo ? "Ganti foto" : "Foto"} />}
                </Stack>
              );
            })}
          {!isCard && (
            <Stack>
              <h3 class="font-medium">Galeri</h3>
              {gallery.length > 0 && (
                <div class="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
                  {gallery.map((photo) => (
                    <Thumb base={base} photo={photo} label="Foto galeri" />
                  ))}
                </div>
              )}
              {canAdd && <Upload base={base} kind="gallery" label="Tambah foto galeri" />}
            </Stack>
          )}
        </Card>
      )}
    </section>
  );
}

type MusicProps = { base: string; current: TrackRow | null; tracks: TrackRow[]; hasMusic: boolean };

/** F-23: background music from the licensed library. */
export function MusicSection({ base, current, tracks, hasMusic }: MusicProps) {
  const options: Option[] = [["", "Tanpa musik"], ...tracks.map((track): Option => [String(track.id), `${track.title} · ${track.artist}`])];
  return (
    <section id="musik" class="flex flex-col gap-3">
      <h2 class="text-lg font-semibold">Musik</h2>
      {!hasMusic && <p class="text-sm opacity-70">Paket ini belum termasuk musik.</p>}
      {hasMusic && tracks.length === 0 && <p class="text-sm opacity-70">Pustaka musik masih kosong.</p>}
      {hasMusic && tracks.length > 0 && (
        <Card>
          <Form action={`${base}/music`}>
            <Select label="Lagu" name="trackId" options={options} value={current ? String(current.id) : ""} />
            <Button>Simpan</Button>
          </Form>
        </Card>
      )}
    </section>
  );
}
