import type { LegalTexts } from "../legal-texts";

export const en: LegalTexts = {
  updated: "Effective from",
  contact: "Contact us",
  missingName: "[business name not filled in yet]",
  missingAddress: "[business address not filled in yet]",
  languageNote: "This is a translation. If it differs from the Indonesian version, the Indonesian version applies.",
  terms: ({ brand, company, address, email }) => ({
    title: "Terms of service",
    intro: `These terms cover the use of ${brand}, a paid online app for making digital invitations and greeting cards. By creating an account or paying, you agree to them.`,
    sections: [
      ["Who we are", [`${brand} is run by ${company}, at ${address}. You can reach us at ${email}.`]],
      ["Your account", ["You can invite others to fill in a page with you. They see its content and guest list, so only invite people you trust. Paying and publishing stay with the owner of the page.", "You must be at least 18 years old, or use the service with the permission of a parent or guardian.", "Give correct details and keep your password safe. Tell us if someone else is using your account."]],
      [
        "Prices and payment",
        [
          "Making a page and previewing it is free. You pay once for each page when you publish it, for what it uses. There is no subscription.",
          "A discount code or sale lowers the price until its last day, or until it is used up. Discounts are not added together, cannot be exchanged for money and do not change what you have already paid. A price that is crossed out is our normal price.",
          "The price shown when you pay is the one that applies. A QRIS amount includes a small extra as a unique code, so that your payment can be recognised; the receipt lists it.",
          "Payments in rupiah use QRIS through Nyecan. For payments in any other currency, our reseller Polar Software, Inc. is the merchant of record: Polar sells to you, collects any tax that is due, and sends its own receipt. Polar's buyer terms then apply as well.",
          "Content added after publishing is billed separately. The Refunds page explains when you get money back.",
        ],
      ],
      [
        "How long a page lasts",
        [
          "RSVPs and wishes stay open until 1 year after the last event for an invitation, or 90 days after a greeting card is published or, if you set a time, opens. The page is then archived: it can still be opened, but takes no new replies.",
          `A page can be opened for as long as ${brand} is in service. If we close the service, we will tell you by email at least 90 days ahead.`,
        ],
      ],
      [
        "What you upload",
        [
          "The photos, text and data you add stay yours. You allow us to store and show them only to run this service.",
          "Make sure you may use them, which includes permission from the people in the photos and a lawful reason to enter guests' names and numbers.",
          "Only upload a song of your own if you have the right to use it on a page that others can open. Rights holders can write to us, and we remove the song if they are right.",
          "You may use the designs and music we provide on your page, but not take them out to sell or to use outside this service.",
        ],
      ],
      ["What is not allowed", [["Fraud, pretending to be someone else, or collecting money under false pretences.", "Content that breaks the law, copyright or someone's privacy, and pornographic, hateful or violent content.", "Bulk messages that people did not ask for.", "Disrupting, breaking into or overloading our systems."], "We can suspend a page that breaks these rules, and we show its owner the reason."]],
      ["Gifts to the hosts", [`Bank account or e-wallet numbers on an invitation are entered by the page's owner. The money goes straight to the account holder. ${brand} does not receive, hold or pass on that money, and does not check the numbers. It is not a fundraising or donation service.`]],
      ["Our responsibility", ["We work to keep the service running, but cannot promise that it will never be interrupted. Check names, dates and addresses before you share a page.", "As far as the law allows, our liability for loss connected to a page is limited to what you paid for that page. Your legal rights as a consumer remain."]],
      ["Leaving", [`You can stop at any time. To delete your account and its pages, write to ${email} from the email address of your account.`]],
      ["Changes and governing law", ["If these terms change in a way that matters to you, we will tell you by email or in the dashboard before the change applies. A page you have paid for keeps what was promised when you paid.", "Indonesian law applies to these terms. We will first try to settle any problem by talking it through."]],
    ],
  }),
  privacy: ({ brand, company, address, email }) => ({
    title: "Privacy policy",
    intro: "This page explains what data we keep, why, for how long, and what your rights are. We do not sell data and do not use advertising trackers.",
    sections: [
      ["Who is responsible", [`${company}, at ${address}, runs ${brand}. For questions about personal data, write to ${email}.`, "For guest lists, the page's owner decides who is on them. We store and process them on the owner's behalf."]],
      [
        "Data about account owners",
        [
          [
            "Your name, email address, password in scrambled form (a hash), and the language you use.",
            "If you sign in with Google or Apple: your name, email, profile picture if provided, and an identifier from that service.",
            "Your IP address and browser type when you sign in, to keep the account safe.",
            "The content of your pages: names, event dates and places, photos, videos, stories, and gift account numbers if you add them.",
            "Only if you enter it yourself under Account: your permission for tips and offers, your WhatsApp number, and the day and month of your birthday, without the year.",
            "The email address of people you invite to manage a page with you, and your own domain if you use one.",
            "If you use the wedding planner: your tasks, budget, payments and notes, the names and phone numbers of vendors, and who helps you with the plan.",
            "Your orders and receipts. We do not receive details of the bank account or card you pay with.",
          ],
        ],
      ],
      [
        "Data about guests and recipients",
        [
          [
            "The name, WhatsApp number and group entered by the page's owner.",
            "When a personal link was first opened, the RSVP, the number of people, and the check-in time at the event.",
            "A food note, if asked for. It can concern health, so only the people who manage the page can see it.",
            "Wishes, words on a card that several people sign, and voice messages that guests choose to record. They appear on the page unless the owner hides them. A reply to a greeting card is only for its sender.",
            "Photos that guests send to the album of an event, with their name if they give it. Only the owner sees a photo until they approve it. We remove the location from a photo before it is sent. Pictures from the photobox stay on the guest’s phone until the guest sends them.",
            "A scrambled code made from the IP address of whoever writes a wish or sends a photo, to prevent spam.",
          ],
          "Anyone who has the link can open a page. We ask search engines not to list pages, and guest lists are never shown in public.",
        ],
      ],
      ["What we use data for", ["To run the service you asked for, process payments, send important emails about your account and pages, keep things secure, and meet legal duties.", "We send tips, offers, reminders and birthday greetings only if you ask for them. You can take that back at any time under Account or with the link in each of those emails, without any effect on the service you use. Reminders use the event date on your page.", "We never use guest data for promotion. We do not send WhatsApp messages to guests; page owners send them themselves.", "If you ask us to email a card, we use the recipient's address only to send the link when the card opens. Please make sure they are happy to receive it."]],
      [
        "Who helps us",
        [
          ["Hostinger: provides the server that holds the app, the database, the photos and the voice messages.", "Cloudflare: carries and protects the traffic between visitors and that server, stores the videos that owners upload and plays them to visitors, and keeps our backups. If you use your own domain, its name is registered there too. The backups are encrypted before they are sent, and Cloudflare does not have the key.", "Nyecan: QRIS payments. It receives only the amount, order number and type of page, without a name or email.", "Polar: payments in US dollars. We send it the amount, order number and your language; you give Polar your email, country and payment details yourself, under its own privacy policy.", "Resend: sends our emails.", "Pexels: only when you search for free photos in the design editor. Pexels receives the words you search for from our server, and your browser loads the small pictures straight from Pexels, so they see your IP address.", "Google and Apple: only if you choose to sign in through them.", "YouTube (Google): only when a guest plays a video that the page owner added. It then receives data such as the guest's IP address, under Google's privacy policy.", "OpenStreetMap Foundation: only when a guest opens the map of a venue, or an owner places a pin. OpenStreetMap then receives data such as the IP address, and the place the owner searches for."],
          "Some of these providers may process data outside Indonesia. We give data to others only when the law requires it.",
        ],
      ],
      [
        "How long we keep it",
        [
          [
            "Guest data, RSVPs, wishes, voice messages and photos from guests: deleted 90 days after the page is archived. The owner can delete them earlier, and we send a reminder by email 7 days ahead.",
            "Accounts and page content: for as long as the account exists, or until you ask us to delete them.",
            "Permission for offers, WhatsApp number and birthday: until you remove them under Account. The WhatsApp number is deleted as soon as you take the permission back.",
            "Sign-in sessions: deleted automatically once they end, after about 30 days without use at most.",
            "A review you write about us: until you delete it under Account or delete the account. Your name and words appear on our site only if you agree, and only after we have read them.",
            "The email address of someone you invite to manage a page: until they accept or you cancel, at most 14 days.",
            "A wedding plan: until you delete it or your account. Whoever has its link can join it after signing in, until you turn the link off.",
            "The email address you give us to send a card to: 30 days after the card was sent.",
            "Backups: whatever is deleted from the app can stay in our backups for up to 30 days more, and then disappears from them automatically.",
            "Orders and receipts: 10 years, for tax and bookkeeping duties.",
          ],
        ],
      ],
      ["Cookies and browser storage", ["We use only what is needed: to keep you signed in and to remember your language, dark mode and menu layout. There are no advertising or analytics cookies.", "Our own server counts how often pages are opened, which site and country visits come from, and on what kind of device. The counts contain no names, IP addresses or which invitation was opened, and are shared with no one. To avoid counting the same person twice, we keep a scrambled code made from your IP address and browser, which is deleted the next day."]],
      ["Your rights", ["You can ask for a copy of your data, have it corrected or deleted, limit how it is used, or withdraw consent. Guests have the same rights and can contact the page's owner or us.", `Write to ${email}. We respond within 72 hours. To protect you, we may ask for proof that the data is yours.`]],
      ["Security", ["Connections are encrypted, passwords are stored as hashes, and only the people who manage a page can open its data. If personal data is leaked, we will tell you and the authorities within 72 hours of finding out."]],
      ["Children", ["Accounts are not meant for people under 18 without a parent's permission. If a page shows a child's name or photo, such as a birthday invitation, make sure the parent or guardian agrees."]],
      ["Changes", ["If this policy changes in a way that matters, we will tell you by email or in the dashboard before the change applies."]],
    ],
  }),
  refund: ({ brand, email }) => ({
    title: "Refunds",
    intro: "You can preview a page for free before you pay. If something is still wrong after paying, these are the rules.",
    sections: [
      ["Full refund", [["You ask within 14 days of paying, and the page has not been shared with guests or recipients.", "You paid the same bill twice.", "The page cannot be published or opened because of a fault on our side, and we have not fixed it within 3 working days of your report."]]],
      ["Not refunded", [["A page that has been shared and works as it should.", "Paid content that you removed yourself, such as photos.", "A page suspended for breaking the Terms of service."], "Your rights under the consumer law of your country remain."]],
      ["How to ask", [`Write to ${email} from the email address of your account, with the receipt number and the reason. We answer within 3 working days.`]],
      ["How and when you are paid back", ["If you paid through Polar, in any currency other than rupiah, Polar returns the money to the payment method you used.", `For QRIS, we send the money to your bank account or e-wallet within 14 working days of approval, because a QRIS payment cannot always be returned to where it came from. We ask only for the account number and name. ${brand} never asks for a PIN, OTP or password.`, "Once the money is returned, the page is taken offline."]],
    ],
  }),
};
