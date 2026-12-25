import { describe, expect, test } from "bun:test";
import { formatEventTime, isLocalDateTime } from "../src/domain/datetime";
import { interactiveUntil, nextStatus, publishBlockers } from "../src/domain/page-rules";
import { mostCommonCountry, normalizePhone } from "../src/domain/phone";
import { generateRecipientCode, isRecipientCode } from "../src/domain/recipient-code";
import { parseRecipientLines } from "../src/domain/recipient-import";
import { summarizeRsvps } from "../src/domain/rsvp-summary";
import { parseHttpsUrl } from "../src/domain/safe-url";
import { validateSlug } from "../src/domain/slug";
import { whatsappUrl } from "../src/domain/whatsapp";
import { LOCALE_CODES } from "../src/i18n/locales";
import { buildShareText } from "../src/i18n/share-texts";

describe("AC-01.3 slug rules", () => {
  test("accepts lowercase letters, digits and single hyphens", () => {
    expect(validateSlug(" Budi-Ani ")).toEqual({ ok: true, value: "budi-ani" });
  });
  test.each(["ab", "-budi", "budi-", "bu--di", "budi_ani", "a".repeat(41)])("rejects malformed %p", (raw) => {
    expect(validateSlug(raw)).toEqual({ ok: false, error: "invalid_format" });
  });
  test.each(["admin", "login", "dashboard", "terms", "pricing"])("rejects reserved %p", (raw) => {
    expect(validateSlug(raw)).toEqual({ ok: false, error: "reserved" });
  });
});

describe("AC-03.2 phone normalization", () => {
  test.each([
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["81234567890", "6281234567890"],
  ])("%p becomes %p", (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });
  test.each([
    ["+65 9123 4567", undefined, "6591234567"],
    ["0065 9123 4567", undefined, "6591234567"],
    ["+44 (0)7911 123456", undefined, "447911123456"],
    ["+62 0812 3456 7890", undefined, "6281234567890"],
    ["012-345 6789", "MY", "60123456789"],
    ["090-1234-5678", "JP", "819012345678"],
    ["9123456789", "IN", "919123456789"],
    ["+62 812 3456 7890", "SG", "6281234567890"],
  ] as const)("T-024 %p in %p becomes %p", (raw, country, expected) => {
    expect(normalizePhone(raw, country)).toBe(expected);
  });
  test("T-024 a local number is refused under the wrong country", () => {
    expect(normalizePhone("0812-3456-7890", "SG")).toBeNull();
    expect(normalizePhone("+1 415 555 2671 x12")).toBeNull();
  });
  test("T-024 the form starts on the country most recipients use", () => {
    expect(mostCommonCountry([])).toBe("ID");
    expect(mostCommonCountry([null, "6591234567", "6281234567890"])).toBe("ID");
    expect(mostCommonCountry(["6591234567", "6591234568", "6281234567890"])).toBe("SG");
  });
  test.each(["021555123", "12345", "abc"])("rejects non-mobile %p", (raw) => {
    expect(normalizePhone(raw)).toBeNull();
  });
});

describe("AC-03.1 recipient codes", () => {
  test("are 8 symbols from the unambiguous alphabet", () => {
    for (let i = 0; i < 2000; i++) expect(isRecipientCode(generateRecipientCode())).toBe(true);
  });
  test("skip biased bytes instead of folding them", () => {
    let call = 0;
    const fill = (bytes: Uint8Array) => {
      bytes.fill(call++ === 0 ? 255 : 0);
      return bytes;
    };
    expect(generateRecipientCode(fill)).toBe("22222222");
  });
});

describe("BR-02 event time display", () => {
  test("formats wall-clock time with the Indonesian zone label", () => {
    expect(formatEventTime("2027-02-13T09:00", "Asia/Jakarta")).toBe("Sabtu, 13 Februari 2027 · 09.00 – selesai WIB");
    expect(formatEventTime("2027-02-13T19:00", "Asia/Makassar", "2027-02-13T21:30")).toBe("Sabtu, 13 Februari 2027 · 19.00–21.30 WITA");
  });
  test("rejects impossible dates", () => {
    expect(isLocalDateTime("2027-02-30T10:00")).toBe(false);
    expect(isLocalDateTime("2027-02-28T24:00")).toBe(false);
    expect(isLocalDateTime("2027-02-28T10:00")).toBe(true);
  });
});

describe("AC-02.1 publish requirements", () => {
  test("invitations need a person and an event", () => {
    expect(publishBlockers({ kind: "invitation", peopleCount: 0, eventCount: 0, senderName: "", message: "" })).toEqual(["needs_person", "needs_event"]);
    expect(publishBlockers({ kind: "invitation", peopleCount: 1, eventCount: 1, senderName: "", message: "" })).toEqual([]);
  });
  test("cards need a sender and a message", () => {
    expect(publishBlockers({ kind: "card", peopleCount: 0, eventCount: 0, senderName: " ", message: "" })).toEqual(["needs_sender", "needs_message"]);
    expect(publishBlockers({ kind: "card", peopleCount: 0, eventCount: 0, senderName: "Keluarga Budi", message: "Mohon maaf lahir batin" })).toEqual([]);
  });
});

describe("page state machine", () => {
  test("allows only documented transitions", () => {
    expect(nextStatus("draft", "publish")).toBe("published");
    expect(nextStatus("published", "unpublish")).toBe("draft");
    expect(nextStatus("archived", "publish")).toBeNull();
    expect(nextStatus("suspended", "publish")).toBeNull();
    expect(nextStatus("draft", "archive")).toBeNull();
  });
});

describe("BR-04 interactive period", () => {
  test("invitations stay open until one year after the last event", () => {
    expect(interactiveUntil("invitation", "2027-01-01T00:00:00.000Z", ["2027-02-13T09:00", "2027-02-14T19:00"])).toBe("2028-02-14T23:59:59.999Z");
  });
  test("a 29 February event rolls over to 1 March", () => {
    expect(interactiveUntil("invitation", "2028-01-01T00:00:00.000Z", ["2028-02-29T10:00"])).toBe("2029-03-01T23:59:59.999Z");
  });
  test("cards stay open for 90 days after publishing", () => {
    expect(interactiveUntil("card", "2027-03-01T00:00:00.000Z", [])).toBe("2027-05-30T00:00:00.000Z");
  });
});

describe("AC-03.4 pasted recipient lines", () => {
  test("keeps valid rows and reports invalid ones", () => {
    const result = parseRecipientLines("Budi, 0812-3456-7890\n\nKeluarga Ahmad\nSiti; 021555\n" + "x".repeat(81));
    expect(result.accepted).toEqual([
      { name: "Budi", phone: "6281234567890" },
      { name: "Keluarga Ahmad", phone: null },
    ]);
    expect(result.rejected.map((r) => [r.line, r.reason])).toEqual([
      [4, "phone_invalid"],
      [5, "name_length"],
    ]);
  });
});

describe("AC-06.1 RSVP summary", () => {
  test("counts answers, headcount and recipients without an answer", () => {
    const summary = summarizeRsvps(
      [
        { attendance: "yes", pax: 2, recipientId: 1 },
        { attendance: "no", pax: 0, recipientId: 2 },
        { attendance: "yes", pax: 3, recipientId: null },
        { attendance: "maybe", pax: 0, recipientId: 3 },
      ],
      5,
    );
    expect(summary).toEqual({ yes: 2, no: 1, maybe: 1, unanswered: 2, attendingPax: 5 });
  });
});

describe("BR-03 user links", () => {
  test("only https URLs pass", () => {
    expect(parseHttpsUrl("https://maps.app.goo.gl/abc")).toBe("https://maps.app.goo.gl/abc");
    expect(parseHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(parseHttpsUrl("http://example.com")).toBeNull();
  });
});

describe("F-11 WhatsApp share text", () => {
  const link = "https://x.test/u/a?to=ABCDEFGH";
  const wedding = { kind: "invitation", occasion: "wedding", title: "The Wedding of", senderName: "", people: [{ role: "groom", fullName: "Budi" }, { role: "bride", fullName: "Ani" }], link, asksRsvp: true } as const;
  const birthdayCard = { kind: "card", occasion: "birthday_card", title: "Happy Birthday", senderName: "Sam", people: [], link, asksRsvp: true } as const;

  test("an Indonesian invitation greets the guest, carries the link and is signed by the couple", () => {
    const text = buildShareText({ ...wedding, locale: "id", recipientName: "Pak Joko" });
    expect(text).toStartWith("Kepada Yth. Pak Joko,");
    expect(text).toContain("hari pernikahan kami");
    expect(text).toContain(`\n${link}\n`);
    expect(text).toEndWith("\n\nBudi & Ani");
    expect(whatsappUrl("6281234567890", text)).toStartWith("https://wa.me/6281234567890?text=Kepada%20Yth.");
  });

  test("T-070: the message is in the language of the page", () => {
    expect(buildShareText({ ...wedding, locale: "en", recipientName: "Emma" })).toBe(`Dear Emma,\n\nWith joyful hearts, we invite you to celebrate our wedding day with us.\n\nSee the details and let us know if you can come:\n${link}\n\nBudi & Ani`);
    expect(buildShareText({ ...birthdayCard, locale: "en", recipientName: "Emma" })).toBe(`To Emma,\n\nHappy Birthday\n\nHere is a card for you:\n${link}\n\nSam`);
    expect(buildShareText({ ...wedding, locale: "ja", recipientName: "田中" })).toStartWith("田中 様\n\n");
    for (const page of [wedding, birthdayCard]) {
      const texts = LOCALE_CODES.map((locale) => buildShareText({ ...page, locale, recipientName: "Emma" }));
      expect(new Set(texts).size).toBe(LOCALE_CODES.length);
      for (const text of texts) expect(text).toContain(`\n${link}\n`);
    }
  });

  test("the host signs for a child, and a name the owner wrote goes first", () => {
    const aqiqah = { ...wedding, occasion: "aqiqah", locale: "en", recipientName: "Emma", people: [{ role: "child", fullName: "Zaid" }, { role: "host", fullName: "Omar & Lina" }] } as const;
    expect(buildShareText(aqiqah)).toEndWith("\n\nOmar & Lina");
    expect(buildShareText({ ...aqiqah, senderName: "The Rahman family" })).toEndWith("\n\nThe Rahman family");
    expect(buildShareText({ ...aqiqah, people: [] })).toEndWith("\n\nThe Wedding of");
  });
});
