import type { ArticleTexts } from "../articles";

export const en: ArticleTexts = {
  onThisPage: "On this page",
  updated: "Updated",
  designs: "Designs to start from",
  readNext: "Read next",
  blog: {
    title: "Blog: invitations and greeting cards",
    heading: "Blog",
    intro: "Wording to copy, when to send, and how to invite people so that they read it and answer.",
    archive: "All articles",
  },
  about: {
    title: "About Wrenletters",
    intro: "Wrenletters is an online service from Indonesia for making digital invitations and greeting cards that greet every reader by name.",
    sections: [
      ["what", "What we make", ["Invitations for weddings, birthdays, baby showers, graduations, housewarmings and other gatherings. Also greeting cards for holidays, birthdays and saying thank you.", "You pick a template or design your own, add your words and photos, and send a link. Every guest gets a link with their own name, and you see who is coming. It all runs in the browser, with no app to install.", { link: ["/catalog/wedding", "See the catalog"] }]],
      [
        "how",
        "How we work",
        [
          {
            points: [
              "*Pay once per page.* There is no subscription. Creating and previewing are free, and a card with a free theme can be published without paying.",
              "*Gifts go straight to you.* Guests send gifts to your own bank account or e-wallet. We never receive or hold that money.",
              "*Your page is not for strangers to find.* We ask search engines not to list your invitations and cards.",
              "*Guest data is not kept forever.* Names, WhatsApp numbers, replies and wishes are deleted 90 days after a page stops taking answers. You can delete them sooner.",
            ],
          },
          { link: ["/privacy", "Read the privacy policy"] },
        ],
      ],
      ["languages", "For guests anywhere", ["Guest pages come in 12 languages, including Arabic, which reads from the right. Many templates take their style from a region or country, such as Javanese shadow puppets, Bali, Japan, India, Portugal and Mexico."]],
      ["company", "Who is behind it", ["Wrenletters is run by PT Griya Srawung Murakabi, a company based in Cilacap, Central Java, Indonesia.", "Questions or ideas? Write to us by email."]],
    ],
  },
  articles: {
    "wedding-invitation-wording": {
      title: "Wedding invitation wording: order and examples",
      intro: "What to write on a wedding invitation, from the first line to the RSVP, with example sentences you can copy.",
      sections: [
        [
          "order",
          "What goes where",
          [
            "Guests look for three things: who is getting married, when, and where. The rest can be as poetic as you like, as long as those three are easy to find.",
            { steps: ["Who is inviting: the couple, their parents, or both families.", "The request to come.", "The names of the couple.", "Day, date and time of the ceremony.", "Venue, full address and a map link.", "The reception, with its own time and place if they differ.", "How to reply, and by when."] },
          ],
        ],
        [
          "opening",
          "Opening lines",
          [
            { sample: ["Hosted by both families", "The Miller and Clark families warmly invite you to the wedding of Anna and David."] },
            { sample: ["Hosted by the couple", "We are getting married, and we would love you to be there when we do."] },
            { sample: ["Religious", "Thankful for the love that brought us together, we invite you to witness our marriage before God."] },
            { sample: ["Relaxed", "It is official, there is a date, and there will be cake. Come and celebrate with us."] },
          ],
        ],
        [
          "closing",
          "Closing lines",
          [
            { sample: ["Formal", "We would be honoured by your presence. Kindly reply by the first of May."] },
            { sample: ["Warm", "Thank you for being part of our story so far. We cannot wait to see you there."] },
            { sample: ["Asking for a number", "Please tell us by 1 May who is coming with you, so there is a chair and a plate for everyone."] },
          ],
        ],
        [
          "delicate",
          "Things that are hard to say",
          [
            { sample: ["No plus-ones", "Our venue is small, so this invitation is for the names shown on it. Thank you for understanding."] },
            { sample: ["Gifts", "Having you with us is the gift. If you would like to give something more, a contribution to our first home would mean a lot."] },
            { sample: ["A parent who has died", "Anna, daughter of Ruth Miller and the late John Miller."] },
          ],
        ],
        [
          "check",
          "Before you send it",
          [
            { points: ["The weekday matches the date.", "Both families have read the spelling of every name.", "The time zone is written down if guests join from elsewhere.", "Somebody else has opened the map link on their own phone."] },
            { link: ["/catalog/wedding", "See wedding invitation templates"] },
          ],
        ],
      ],
    },
    "whatsapp-invitation-message": {
      title: "How to send an invitation on WhatsApp",
      intro: "Messages to send with your invitation, for family, colleagues and friends, and a kind way to remind people who have not replied.",
      sections: [
        ["personal", "One person at a time, by name", ["A message to a group is easy to miss, and people may wonder whether they are really invited. Write to each person and begin with their name. For older relatives, call or visit first and send the invitation afterwards as a note to keep."]],
        [
          "messages",
          "Messages to copy",
          [
            { sample: ["For an older relative", "Dear Aunt Rose, we have wonderful news: we are getting married next month, and it would mean so much to have you there. Everything you need is in this invitation. I will call you this weekend too."] },
            { sample: ["For a manager or colleague", "Good afternoon, Ms Carter. I would be delighted if you could join us at our wedding reception. The time and place are in the invitation below. Thank you."] },
            { sample: ["For a friend", "Tom! We are getting married and you have to be there. All the details are in here. Let me know if you can make it."] },
          ],
        ],
        ["contents", "What to put in the message", [{ points: ["Their name and yours. They may not have your number saved.", "What the event is and when, so the message helps even before the link is opened.", "One link only, at the end.", "A request to reply, with a clear date."] }, "Many people are careful with links from unknown numbers, and rightly so. Say who you are first, and never send an invitation as an app file (APK)."]],
        ["remind", "Reminding people who have not replied", ["Wait about a week, then remind them once. Ask for a number, not for a reason.", { sample: ["Reminder", "Hi Mira, we are counting chairs for Saturday the 12th. Can you make it, and how many of you will there be? Thank you!"] }]],
        ["with-us", "With Wrenletters", ["Paste your list of names, and every guest gets a link of their own. You can send it on WhatsApp from the guest list, then see who has opened it and who has replied.", { link: ["/docs/guests", "Read the guide to sending"] }]],
      ],
    },
    "when-to-send-invitations": {
      title: "When should you send invitations?",
      intro: "How far ahead to send invitations for weddings, birthdays, graduations and other events, and when to ask for replies.",
      sections: [
        ["short", "The short answer", [{ points: ["*Wedding:* 6 to 8 weeks ahead.", "*Birthday:* 3 weeks ahead, or a month for a milestone.", "*Graduation or housewarming:* 2 to 3 weeks ahead.", "*Aqiqah or naming day:* as soon as the day and place are fixed, since it often comes soon after the birth.", "*Reunion:* 1 to 2 months ahead, because many people travel."] }, "These are habits, not rules, and they differ by country. In Indonesia, for example, 3 to 4 weeks is usual for a wedding. What matters is that guests can still plan around it."]],
        ["far", "Guests who have to travel", ["Tell them the date early, even when the invitation is not ready. One short message lets them ask for leave and look for tickets.", { sample: ["Save the date", "Please keep Saturday 12 June free. We are getting married in Lisbon! The full invitation will follow."] }]],
        ["avoid", "Days to avoid", [{ points: ["The last week before a big holiday, when messages drown in greetings.", "Late at night or very early, above all for older relatives.", "Far too early. An invitation that arrives many months ahead needs a reminder later."] }]],
        ["reply", "When to ask for replies", ["Ask your caterer when they need the final number, and set your date some days before that. Use the days between to call those who have not answered."]],
        ["change", "If the plan changes", ["Send everyone a new message that names both the old time and the new one. On a digital invitation you can change the time and place without sending the link again, but guests who have already read it still need to hear from you.", { link: ["/wedding-planner", "Plan your wedding for free"] }]],
      ],
    },
    "digital-or-printed-invitations": {
      title: "Digital or printed invitations: which fits you?",
      intro: "An honest comparison of digital and printed invitations on cost, manners and practical matters, and how to use both.",
      sections: [
        ["digital", "When digital fits better", [{ points: ["Your guests live in many cities or countries.", "You need a reliable number of guests.", "There is little time to prepare.", "The time or place may still change.", "You want to include a map, photos or music."] }]],
        ["printed", "When printed fits better", [{ points: ["Many of your guests rarely use a phone.", "In your family, handing over an invitation in person is a sign of respect.", "You want something to keep in an album."] }, "We sell digital invitations, but in these cases paper really is the better choice."]],
        ["cost", "Comparing the cost", ["The cost of printed invitations grows with every copy and every stamp. A digital invitation is usually paid once for one page. Count your own time as well: writing names, delivering, and noting down replies one by one.", { link: ["/pricing", "See the prices of Wrenletters"] }]],
        ["both", "Using both", ["Many families print a few for parents, grandparents and guests of honour, and send everyone else the digital one. Use exactly the same words, date and time on both.", "A QR code on the printed invitation can open the map and the reply form, so that every answer still ends up in one place."]],
        ["polite", "Is a digital invitation polite?", ["Yes, as long as it feels meant for the person. Use their name, write a few words of your own, and do not just drop a link in a group.", { link: ["/blog/whatsapp-invitation-message", "Messages to send on WhatsApp"] }]],
      ],
    },
  },
};
