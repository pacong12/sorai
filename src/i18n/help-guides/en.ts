import { INCLUDED_RECIPIENTS, INCLUDED_PHOTOS, MAX_PHOTOS } from "../../domain/billing";
import type { HelpWriter } from "../help-guides";

export const en: HelpWriter = (d, { howToPay }) => ({
  title: "Guides",
  intro: "How to make a page, send it to your guests and follow up on their answers.",
  onThisPage: "On this page",
  next: "Next",
  previous: "Previous",
  stuck: "Still stuck?",
  write: "Email us your question, along with the address of your page.",
  guides: {
    "getting-started": {
      title: "Make your first page",
      intro: "From an empty account to a finished invitation or greeting card. Creating and previewing cost nothing.",
      sections: [
        ["account", "Create an account", ["Sign up with your email and a password, or with Google if that button is shown.", `We send a link to your email. Open it to confirm the address, so we can email you when a page goes live. If it did not arrive, look in your spam folder, then choose *${d.resendLink}* on *${d.myPages}*.`]],
        [
          "kinds",
          "Invitation or greeting card?",
          [
            {
              points: [
                "An invitation asks people to come. It has people, events with a time and place, and an RSVP.",
                "A greeting card sends a message. It has no event and no RSVP, but the reader can write back to you.",
              ],
            },
            "Choose carefully: the kind and the occasion cannot be changed once the page exists. Everything else can.",
          ],
        ],
        [
          "steps",
          "Fill in the page",
          [
            {
              steps: [
                `On *${d.myPages}*, choose *${d.newPage}*.`,
                "Pick an invitation or a greeting card, then the occasion.",
                `Pick a format, a template and the *${d.pageAddress}*. The address is part of your link, such as wrenletters.online/u/anna-david, and cannot be changed later.`,
                `Under *${d.partsTitle}*, switch off what you do not need. Whatever you filled in there is kept.`,
                "Fill in each step. Your work is saved when you move to another step, so you can stop and continue later.",
                `The last step shows the page as your guests will see it. When it looks right, choose *${d.payAndPublish}*.`,
              ],
            },
          ],
        ],
        [
          "needed",
          "What a page needs before it can go out",
          [
            {
              points: ["An invitation needs at least one person and one event.", "A greeting card needs a sender name and a message."],
            },
            "Everything else is optional. Empty fields are left off the page.",
          ],
        ],
      ],
    },
    design: {
      title: "Choose the look",
      intro: "Formats, templates, photos, video, music and the language your guests read.",
      sections: [
        ["format", "Format", ["The format decides how the page opens: as a long page, an envelope, a book, a poster, a ticket and so on. Each occasion offers the formats that suit it.", "You can switch at any time. The content stays the same."]],
        [
          "own-design",
          "Design your own card",
          [
            "For greeting cards only. Open *Designs* in the menu and press *New design*, or choose *Your own design* under the format of your card. There you arrange text, photos, decorations, colors and motion on a canvas.",
            {
              points: [
                "Start from *Samples*. *Change the style* swaps the fonts and colors of the whole card and leaves its content alone.",
                "Drag to move, double-tap to write. Right-click, or hold your finger still, to copy, lock or delete.",
                "To swap a photo, pick it and choose *Replace photo*, or drag a new one onto it. Its size and frame stay.",
                "Under *Photos*, lay down one of the *Empty frames* and tap it to fill it. Double-tap a photo to move it inside its frame.",
                "If part of a photo is still cut off, choose *Whole photo* or *Match the frame to the photo*.",
                "A card can have up to 10 pages. Press *Add a page* below the last one, and use the arrows above each page to put them in order. Recipients swipe the card to turn the page.",
                "*Guest name* on the card changes with the link each recipient opens.",
                "On a computer: hold Alt while dragging to duplicate, hold Space to move around when zoomed in.",
              ],
            },
            "Only photos used on the canvas are billed, not the ones you upload. Photos that are on no card at all are deleted automatically after 30 days.",
          ],
        ],
        ["template", "Template", [`The template is the drawing and its animation. The ones marked *${d.suits}* were made for your occasion, but you can use any of them.`, `Some templates are premium and add to the bill. To change a published page to a premium template, choose *${d.unpublish}* first, pick the template, then pay.`]],
        [
          "photos",
          "Photos",
          [
            {
              points: [
                "JPG, PNG, WebP, or HEIC from an iPhone. After you choose a photo you can crop, zoom and turn it. Photos over 5 MB are made smaller there.",
                `One page holds up to ${MAX_PHOTOS} photos. The first ${INCLUDED_PHOTOS} are free; each one after that adds to the bill.`,
                "Without a cover photo, the cover uses the drawing of the template.",
                `Under *${d.galleryLayout}* you choose how the gallery is arranged.`,
              ],
            },
          ],
        ],
        ["video", "Video", [`Put the video on YouTube first, as *Unlisted* if only your guests should see it. Then paste its link under *${d.youtubeLink}*.`, "Guests see a play button. Nothing is loaded from YouTube until they press it. A video is free."]],
        ["voice", "Your voice on a card", [`On a greeting card, choose *${d.record}* under *${d.voiceTitle}* and speak for up to 60 seconds. It is saved when you stop, and you can record it again.`, "The recipient presses play to hear it. A voice message is free."]],
        ["lettering", "Lettering", [`Under *${d.nameFont}* you choose the letters of the names and headings. They are made for Latin letters; other scripts keep their usual look.`]],
        ["music", "Music", ["Pick a song from our library, free of charge. It never starts by itself: guests press play when they want to hear it."]],
        ["language", "Page language", [`Under *${d.pageLanguage}* you choose the language of the buttons and labels your guests see. There are 12. What you write yourself is not translated.`]],
      ],
    },
    guests: {
      title: "Add and invite guests",
      intro: "Give every guest a link of their own, choose who sees which event, and send the links.",
      sections: [
        ["why", "Why a personal link", ["The page greets the guest by name, and their answer is matched to them on your list. You also see whether they have opened it.", "You can share the general link too. It works the same, but guests type their own name when they answer."]],
        [
          "add",
          "Add guests",
          [
            {
              steps: [
                `Open your page and choose *${d.tabs.guests}*, then *${d.tabs.recipients}*.`,
                `Choose *${d.addRecipient}* for one guest, or *${d.pasteTitle}* for many.`,
                `For many guests, choose *${d.guestTemplate}*, fill it in and pick it with *${d.guestFile}*. An Excel or CSV list of your own works too. You can also paste one guest per line: the name, a comma, then the WhatsApp number. The number may be left out.`,
                `Choose the country for numbers without a + in front, then *${d.addAll}*.`,
              ],
            },
            "The file is read on your own device, and you see the lines before you add them. Lines we cannot read stay in the box, so you can correct them and add them again. You can add names or numbers to your file and upload it again: guests already on the list are not added twice.",
            `The price of a page includes ${INCLUDED_RECIPIENTS} recipients. For more, switch on the extra under *${d.tabs.bill}*.`,
          ],
        ],
        ["private", "Invite some guests to one event only", ["You can keep an event, such as the ceremony, for selected guests.", { steps: [`In the event, tick *${d.privateEventBadge}*.`, `Under *${d.tabs.recipients}*, edit a guest and tick the event under *${d.privateEventsTitle}*.`] }, "Only those guests see the event, on their own link. It does not appear on the general link."]],
        [
          "send",
          "Send the links",
          [
            "You send the links yourself. We never write to your guests.",
            {
              points: [
                `*${d.sendWhatsapp}* opens WhatsApp with a message and the guest's link. You press send. The message is in the language of your page, and you can change the words before you send it.`,
                `*${d.copyLink}*, in the menu next to a guest, copies the link for email, SMS or any other app.`,
              ],
            },
            "Send a personal link only to the guest it belongs to. Anyone who has it can answer in that guest's name.",
          ],
        ],
        ["schedule", "Let a card open at midnight", [`Under *${d.openingTitle}* you choose a day and time, and the time zone of the recipient. You can send the link before that.`, `Until then the recipient sees a countdown, without your title, message or photos. The card opens by itself on time. To have us send the link at that moment, fill in *${d.sendCardTo}*. The card must be published by then, and your own email confirmed.`]],
        ["qr", "QR code", [`On *${d.tabs.overview}*, *${d.qrTitle}* gives you a code in the color of your template, in five shapes, such as a heart. Print it on a card or a sign; whoever scans it opens your page. Scan it yourself once before you print.`]],
        ["picture", "Send a picture or print a card", [`Once the page is published, *${d.imageTitle}* makes a picture for a status, a story or a chat, and a PDF in A5 or A6. The PDF has 3 mm extra on every side for the print shop to cut.`]],
      ],
    },
    replies: {
      title: "Follow the answers",
      intro: "See who opened the page, who is coming and what they wrote.",
      sections: [
        ["status", "What the status means", [{ points: [`*${d.notSent}*: you have not sent the link from here yet. A link you copied yourself stays on this status until it is opened.`, `*${d.sent}*: you chose *${d.sendWhatsapp}*. We cannot see whether you pressed send in WhatsApp.`, `*${d.opened}*: the personal link was opened.`] }]],
        ["rsvp", "RSVPs", ["A guest answers yes, no or not sure, and says how many people are coming, up to 2 on one link. A guest with a personal link can answer again to change it, and only the last answer counts.", `*${d.tabs.responses}* adds everything up, including the total number of people.`, `You can set an *${d.rsvpDeadline}*. Answers are accepted until the end of that day. You can also switch on a question about dietary needs and allergies.`]],
        ["wishes", "Wishes and replies", [`Wishes on an invitation are visible to everyone who opens the page. Choose *${d.hide}* next to one to take it off the page.`, "Guests may add a sticker or a voice message of up to 60 seconds.", "Replies to a greeting card are different: only you can read them."]],
        ["together", "One card from many people", [{ steps: [`In the card, choose *${d.openSigning}* under *${d.notesTitle}*. You can do this before you pay.`, `Send the link to your friends or colleagues with *${d.copyLink}*.`, `Read what they wrote under *${d.tabs.responses}*. Choose *${d.hide}* next to anything that does not fit.`, `Choose *${d.closeSigning}* when everyone is done.`] }, "They do not need an account, and they do not see what others wrote until they see the card."]],
        ["export", "Download the list", [`*${d.downloadCsv}* gives you a file that opens in Excel or Google Sheets.`]],
        ["closing", "When answers stop", ["An invitation takes RSVPs and wishes until 1 year after the last event, a greeting card until 90 days after it was published or opened. After that the page stays online, but no longer takes answers."]],
      ],
    },
    "check-in": {
      title: "Check guests in at the door",
      intro: "Every guest shows a QR code, and the reception desk sees who has arrived. For invitations only.",
      sections: [
        ["prepare", "Before the day", [{ steps: [`Open *${d.tabs.guests}*, then *${d.tabs.checkin}*, and choose *${d.turnOnCheckin}*. This is a paid extra.`, "Pay for it. The QR codes start working once the page is published and the extra is paid.", "Make a PIN of 6 digits for the reception desk.", `Send the address of the desk, with *${d.copyLink}*, and the PIN to the people at the door.`] }, "Guests who opened their link earlier see the QR code when they open it again. Only personal links have one."]],
        ["door", "At the door", [{ steps: ["Open the desk on a phone and enter the PIN.", "Scan the guest's QR code with the phone's camera, or search by name.", "Check the number of people and mark them as arrived."] }, "A mistake can be corrected or undone. The desk needs an internet connection."]],
        ["after", "Afterwards", [`Choose *${d.closeDesk}*. Every open desk is signed out, and the list of who arrived stays on your page.`]],
      ],
    },
    "guest-photos": {
      title: "Collect photos from guests",
      intro: "Guests send the photos they took to one album, without an app or account. For invitations only.",
      sections: [
        ["start", "Before the day", [{ steps: [`Open *${d.tabs.guests}*, then *${d.tabs.album}*, and choose *${d.turnOnAlbum}*. This is a paid extra.`, "Pay for it. The album opens once the page is published and the extra is paid.", "Print the QR code for the tables, or share the link. Guests also find the album on your invitation."] }]],
        ["approve", "Choose what everyone sees", [`A new photo is only visible to you. Choose *${d.approve}* for one photo, or *${d.approveAll}*. A photo can be hidden or deleted later as well.`, "An album holds up to 500 photos. They are made smaller on the guest's phone, and the place where they were taken is removed."]],
        ["keep", "Keep the photos", [`*${d.downloadAll}* gives you every photo in one file. Do this in time: photos from guests are deleted together with the other guest data.`]],
      ],
    },
    payments: {
      title: "Pay and publish",
      intro: "You pay once for a page, for what is on it. There is no subscription.",
      sections: [
        ["bill", "What is on the bill", ["The page itself, and only the extras you use: photos, a premium template, more recipients, check-in and the guest photo album. The estimate is shown while you work.", "The current prices are on the pricing page."]],
        ["pay", "How to pay", [howToPay, `Leave the checkout open until it says that the payment has arrived. You can also close it: the page is published either way.`]],
        ["discount", "Using a discount code", [`Choose *${d.discountCode}* at checkout, type the code and press *${d.applyCode}*. The normal price is crossed out and the new total is shown before you pay.`, "Only one discount counts at a time. If a sale is larger than your code, you get the sale."]],
        ["later", "Adding something later", [`You can keep editing after publishing. A new photo or extra gets its own small bill under *${d.tabs.bill}*, and guests see it once it is paid. Changing words, times and places costs nothing.`, "Removing something does not give money back."]],
        ["receipt", "Receipts", [`Every payment has a receipt under *${d.paymentsTitle}*. Choose *${d.printReceipt}* to keep one.`]],
        ["problem", "Paid, but the page is not live?", ["Wait a few minutes and reload. If nothing changes, email us the address of your page and the time you paid. Do not pay again."]],
      ],
    },
    manage: {
      title: "Change, copy or remove a page",
      intro: "What you can still do after publishing, and what happens to your guests' data.",
      sections: [
        ["edit", "Change something", [`Choose *${d.tabs.edit}*. Guests see the change the next time they open their link, so you do not have to send it again. If a time or place changes, tell your guests as well.`]],
        ["copy", "Use a page again", [`*${d.duplicateTitle}*, in the menu of the page, copies the content to a new address, without recipients and wishes. The copy is a new page with its own bill. This is also the way to get another address.`]],
        ["unpublish", "Take it offline", [`*${d.unpublish}* closes the link until you publish again. The content stays, and what you paid for stays paid.`]],
        ["reminders", "Tips and reminders", [`Under *${d.account}* you can ask for tips, offers and reminders: about a draft you have not finished, and a month before a wedding day or birthday comes round again. It is off until you turn it on, and every one of these emails has a link that stops them.`]],
        ["review", "Write a review", [`Once a page is published, you can tell others about it under *${d.account}*. We read it first. You can change or delete it there at any time.`]],
        ["data", "Your guests' data", ["Names, WhatsApp numbers, RSVPs, wishes, and the voice messages and photos of guests are deleted 90 days after a page stops taking answers. We email you a week before, so you can download the list.", `To delete them sooner, choose *${d.guestDataDelete}* under *${d.tabs.recipients}*. This cannot be undone.`]],
      ],
    },
  },
});
