import type { PageTheme } from "../../domain/themes";
import type { PublicMessages } from "../../i18n/public-messages";
import type { PageRow } from "../../modules/pages/pages.repository";
import { Card, Field, Form, LinkButton } from "../ui";
import { Block, PageHeading } from "./blocks";
import { PhotoCard } from "./gallery";
import { Photobox } from "./photobox";
import { GuestShell } from "./guest-shell";

/** T-095: on the invitation, the way to the album. */
export function AlbumBlock({ href, m }: { href: string; m: PublicMessages }) {
  return (
    <Block id="album" title={m.album}>
      <p class="text-center opacity-80">{m.albumLead}</p>
      <div class="text-center">
        <LinkButton href={href}>{m.albumOpen}</LinkButton>
      </div>
    </Block>
  );
}

/** The button wakes up with src/client/guest-photos.ts, so no photo is sent with the place where it was taken still inside. */
function PhotoForm({ action, m }: { action: string; m: PublicMessages }) {
  return (
    <Card>
      <Form action={action} hasFile>
        <div data-guest-photos data-sending={m.sendingPhotos} data-failed={m.photosFailed} data-full={m.album_full} class="contents">
          <label class="flex min-w-0 flex-col gap-1">
            <span class="relative flex min-w-0 items-center gap-3">
              <span class="btn btn-outline has-[+_input]:shrink-0">{m.choosePhotos}</span>
              <input type="file" name="file" accept="image/jpeg,image/png,image/webp" multiple required class="peer absolute inset-0 cursor-pointer opacity-0" />
              <span data-chosen class="min-w-0 truncate rounded text-sm outline-offset-4 peer-focus-visible:outline-2" />
            </span>
          </label>
          <Field label={m.nameOptional} name="name" maxLength={80} autocomplete="name" />
          <p class="text-sm opacity-80">{m.albumNote}</p>
          <button type="submit" disabled class="btn btn-primary">
            {m.sendPhotos}
          </button>
          <p role="status" data-photo-progress class="text-sm empty:hidden" />
        </div>
      </Form>
    </Card>
  );
}

type Props = { page: PageRow; theme: PageTheme; photos: string[]; action: string; open: boolean; /** The day of the party, for on the prints. */ day: string; flash: string | undefined };

export function GuestAlbumView({ page, theme, photos, action, open, day, flash }: Props) {
  return (
    <GuestShell page={page} theme={theme} heading={(m) => m.album} flash={flash} scripts={["/assets/guest-photos.js", "/assets/photobox.js"]}>
      {(m) => (
        <>
          {open && <Photobox action={action} title={page.title || page.senderName} day={day} m={m} />}
          {open && (
            <section class="flex flex-col gap-4">
              <PageHeading>{m.albumOpen}</PageHeading>
              <PhotoForm action={action} m={m} />
            </section>
          )}
          <section id="gallery" class="gallery flex flex-col gap-6" data-view-label={m.viewPhoto} data-close-label={m.close} data-previous-label={m.previous} data-next-label={m.next}>
            <PageHeading>{m.album}</PageHeading>
            {photos.length === 0 ? <p class="text-center opacity-80">{m.albumEmpty}</p> : <div class="page-gallery gallery-grid">{photos.map((photo) => <PhotoCard photo={photo} />)}</div>}
          </section>
        </>
      )}
    </GuestShell>
  );
}
