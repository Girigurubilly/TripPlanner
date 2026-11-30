import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { daySchedule, nextStop, parseTripBook } from "./trip.ts";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bookingStatusOf, bookingTally, cityChapters, dayCities, dayMetaParts, displayStopTime, followNextStop, formatLegDuration, isTransferRide, landingTab, noticeSupplement, pinNextStop, shortDayHint, shortStopName, spotTitleLines, stillToBook } from "./trip-read.ts";

describe("bookingStatus parse", () => {
  it("keeps an explicit field and infers 已訂 / 未訂 from badge or text", () => {
    assert.equal(bookingStatusOf({ name: "Uffizi", bookingStatus: "needed" }), "needed");
    assert.equal(bookingStatusOf({ name: "Last Supper", badge: "已訂" }), "booked");
    assert.equal(bookingStatusOf({ name: "La Ménagère", note: "要訂位，目前未訂" }), "needed");
    assert.equal(bookingStatusOf({ name: "Cafezal" }), undefined);
  });

  it("round-trips optional fields and leaves old JSON without chips", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "old-trip",
      title: "舊行程",
      days: [
        {
          id: "d1",
          city: "osaka",
          label: "第1日",
          title: "難波",
          startDate: "2026-11-30",
          spots: [{ id: "s1", name: "心齋橋" }],
          meals: [{ id: "m1", place: "一蘭" }],
          timeline: ["s1", "m1"],
        },
      ],
    });
    assert.equal(book.days[0].spots[0].bookingStatus, undefined);
    assert.equal(book.days[0].cities, undefined);
    assert.equal(book.days[0].callouts, undefined);
    const modern = parseTripBook({
      schemaVersion: 1,
      id: "new-trip",
      title: "新行程",
      startDate: "2026-12-18",
      days: [
        {
          id: "d1",
          city: "milan",
          cities: ["milan", "florence"],
          label: "18 Dec",
          title: "抵達",
          callouts: [{ tone: "warning", lead: "注意", text: "最後入場 12:45" }],
          spots: [{ id: "s1", name: "Brera", bookingStatus: "needed", at: "08:30", callouts: [{ tone: "info", text: "星期一休館" }] }],
          rides: [{ from: "Centrale", to: "SMN", mode: "火車", travelMin: 115, bufferMin: 40, bookingStatus: "booked", at: "12:09" }],
          timeline: ["s1"],
        },
      ],
    });
    const day = modern.days[0];
    assert.deepEqual(day.cities, ["milan", "florence"]);
    assert.equal(day.callouts?.[0].lead, "注意");
    assert.equal(day.spots[0].bookingStatus, "needed");
    assert.equal(day.spots[0].at, "08:30");
    assert.equal(day.rides[0].bufferMin, 40);
    assert.equal(day.rides[0].bookingStatus, "booked");
  });
});

describe("transfer-step classification", () => {
  it("treats train, flight and taxi as transfers, and keeps short walks slim", () => {
    assert.equal(isTransferRide({ from: "A", to: "B", mode: "步行", detail: "約 10 分", price: "", note: "", spot: "B", entry: "s1", travelMin: 10 }), false);
    assert.equal(isTransferRide({ from: "Centrale", to: "SMN", mode: "火車", detail: "FR9535", price: "", note: "", spot: "", entry: "" }), true);
    assert.equal(isTransferRide({ from: "酒店", to: "FLR", mode: "的士", detail: "約 25 分", price: "€33", note: "", spot: "", entry: "" }), true);
    assert.equal(isTransferRide({ from: "FLR", to: "MAD", mode: "飛機", detail: "VY6038", price: "", note: "", spot: "", entry: "" }), true);
  });
});

describe("city grouping", () => {
  it("lists a transfer day under every city it visits", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "euro-test",
      title: "測試",
      startDate: "2026-12-18",
      days: [
        { id: "d18", city: "milan", label: "18 Dec", title: "抵達", spots: [], timeline: [] },
        { id: "d19", city: "milan", label: "19 Dec", title: "畫廊", spots: [], timeline: [] },
        { id: "d20", city: "milan", label: "20 Dec", title: "城堡", spots: [], timeline: [] },
        { id: "d21", city: "florence", cities: ["milan", "florence"], label: "21 Dec", title: "去佛羅倫斯", spots: [], timeline: [] },
        { id: "d22", city: "florence", label: "22 Dec", title: "米開朗基羅", spots: [], timeline: [] },
        { id: "d26", city: "madrid", cities: ["florence", "madrid"], label: "26 Dec", title: "飛馬德里", spots: [], timeline: [] },
        { id: "d27", city: "madrid", label: "27 Dec", title: "藝術三角", spots: [], timeline: [] },
      ],
    });
    const chapters = cityChapters(book);
    assert.deepEqual(chapters.map((c) => c.city), ["milan", "florence", "madrid"]);
    assert.deepEqual(dayCities(book.days[3]), ["milan", "florence"]);
    assert.deepEqual(
      chapters[0].days.map((d) => d.day.id),
      ["d18", "d19", "d20", "d21"],
    );
    assert.deepEqual(
      chapters[1].days.map((d) => d.day.id),
      ["d21", "d22", "d26"],
    );
    assert.deepEqual(
      chapters[2].days.map((d) => d.day.id),
      ["d26", "d27"],
    );
    assert.equal(chapters[0].days[0].hint, "抵達");
    assert.equal(chapters[0].days[3].hint, "出發");
    assert.equal(chapters[1].days[0].hint, "抵達");
  });
});

describe("stillToBook", () => {
  it("lists needed tickets and meals", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "book-test",
      title: "測試",
      startDate: "2026-12-19",
      days: [
        {
          id: "d19",
          city: "milan",
          label: "19 Dec",
          title: "畫廊",
          spots: [
            { id: "s1", name: "Brera", bookingStatus: "needed" },
            { id: "s2", name: "市集" },
          ],
          meals: [{ id: "m1", place: "Cafezal" }],
          timeline: ["s1", "s2", "m1"],
        },
      ],
    });
    const list = stillToBook(book);
    assert.deepEqual(list.map((item) => item.name), ["Brera"]);
  });
});


describe("formatLegDuration", () => {
  it("keeps short legs in minutes and spells long legs in hours", () => {
    assert.equal(formatLegDuration(40), "約 40 分");
    assert.equal(formatLegDuration(90), "約 90 分");
    assert.equal(formatLegDuration(115, { at: "12:09" }), "12:09–14:04（約 1 小時 55 分）");
    assert.equal(formatLegDuration(400, { at: "01:00" }), "01:00–07:40（約 6 小時 40 分）");
    assert.equal(formatLegDuration(150), "約 2 小時 30 分");
    assert.equal(formatLegDuration(720), "約 12 小時");
    assert.equal(formatLegDuration(150, { at: "17:00 登機" }), "約 2 小時 30 分");
    assert.equal(formatLegDuration(400, { at: "01:00", locale: "en" }), "01:00–07:40 (about 6 hours 40 min)");
  });
});

describe("bookingTally", () => {
  it("counts booked hotels and tickets even when checkboxes are empty", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "tally-trip",
      title: "測試",
      startDate: "2026-12-18",
      overviewHtml: "<table><tbody><tr><td>CX233 香港→米蘭</td><td>已訂</td></tr><tr><td>Hotel Cavour</td><td>已訂</td></tr><tr><td>Brera</td><td>未訂</td></tr></tbody></table>",
      days: [
        {
          id: "d18",
          city: "milan",
          label: "18 Dec",
          title: "抵達",
          hotels: [{ id: "h1", name: "Hotel Cavour", bookingStatus: "booked" }],
          spots: [{ id: "s1", name: "Cenacolo", bookingStatus: "booked" }],
          rides: [{ from: "HKG", to: "MXP", mode: "飛機", detail: "CX233", bookingStatus: "booked", travelMin: 400 }],
          timeline: ["s1", "h1"],
        },
        {
          id: "d19",
          city: "milan",
          label: "19 Dec",
          title: "畫廊",
          hotels: [{ id: "h2", name: "Hotel Cavour", bookingStatus: "booked" }],
          spots: [{ id: "s2", name: "Brera", bookingStatus: "needed" }],
          timeline: ["s2", "h2"],
        },
      ],
    });
    const tally = bookingTally(book, {});
    assert.equal(tally.done, 3); // Cavour once, Cenacolo, CX233
    assert.equal(tally.total, 4); // + Brera
    assert.ok(tally.booked.some((item) => /Cavour|cavour/.test(item.name) || item.key.includes("cavour")));
    assert.deepEqual(tally.needed.map((item) => item.name), ["Brera"]);
  });
});

describe("landingTab", () => {
  it("opens a live trip on today and a future trip on overview", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "live-trip",
      title: "測試",
      startDate: "2026-12-18",
      days: [
        { id: "d18", city: "milan", label: "18 Dec", title: "抵達", spots: [], timeline: [] },
        { id: "d19", city: "milan", label: "19 Dec", title: "畫廊", spots: [], timeline: [] },
      ],
    });
    assert.deepEqual(landingTab(book, new Date("2026-11-30T12:00:00+08:00")), { tab: "overview", dayId: "d18" });
    assert.deepEqual(landingTab(book, new Date("2026-12-19T09:00:00+08:00")), { tab: "days", dayId: "d19" });
  });
});

describe("day walking and stop clocks", () => {
  it("labels walking as the day's total, separate from arrival", () => {
    const day = parseTripBook({
      schemaVersion: 1,
      id: "walk-trip",
      title: "測試",
      startDate: "2026-12-18",
      days: [
        {
          id: "d18",
          city: "milan",
          label: "18 Dec",
          title: "抵達",
          startTime: "07:40",
          walkHtml: "<p>日均約 3 km。</p>",
          spots: [{ id: "drop", name: "到達酒店後放行李", at: "轉車後到酒店先放行李" }],
          timeline: ["drop"],
        },
        {
          id: "d19",
          city: "milan",
          label: "19 Dec",
          title: "畫廊同天台",
          startTime: "08:30",
          walkHtml: "<p>全日步行約 6.1 km。</p>",
          spots: [{ id: "s1", name: "Brera", at: "08:30" }],
          timeline: ["s1"],
        },
      ],
    }).days;
    const arrive = dayMetaParts(day[0]);
    assert.equal(arrive.start, "07:40 抵達");
    assert.equal(arrive.walk, "今日步行約 3 km");
    assert.ok(!arrive.walk.includes("07:40"));
    assert.equal(dayMetaParts(day[0], "en").walk, "About 3 km walking today");
    const d19 = dayMetaParts(day[1]);
    assert.equal(d19.start, "08:30");
    assert.equal(d19.walk, "今日步行約 6.1 km");
  });

  it("does not put the airport clock on a luggage phrase, and keeps an explicit slot", () => {
    const book = parseTripBook({
      schemaVersion: 1,
      id: "clock-trip",
      title: "測試",
      startDate: "2026-12-18",
      days: [
        {
          id: "d18",
          city: "milan",
          label: "18 Dec",
          title: "抵達",
          startTime: "07:40",
          spots: [{ id: "drop", name: "到達酒店後放行李", at: "轉車後到酒店先放行李" }],
          timeline: ["drop"],
        },
        {
          id: "d23",
          city: "florence",
          label: "23 Dec",
          title: "Uffizi 同走廊",
          startTime: "08:15",
          spots: [
            { id: "u", name: "Uffizi", at: "08:15" },
            { id: "c", name: "瓦薩里走廊", at: "14:00" },
          ],
          timeline: ["u", "c"],
        },
      ],
    });
    const luggage = book.days[0];
    const luggageClock = displayStopTime(luggage.spots[0].at, daySchedule(luggage).stops[0]);
    assert.equal(luggageClock, "轉車後到酒店先放行李");
    assert.ok(!luggageClock.includes("07:40"));
    const corridor = book.days[1];
    const sched = daySchedule(corridor);
    const corrClock = displayStopTime(corridor.spots[1].at, sched.stops[1]);
    assert.match(corrClock, /14:00/);
    assert.ok(!corrClock.includes("10:15"));
  });
});

describe("pinNextStop and next-stop jump", () => {
  it("hides the slim bar while the next card is on screen, and follows the real next stop", () => {
    assert.equal(pinNextStop(true, true), false);
    assert.equal(pinNextStop(false, true), true);
    assert.equal(pinNextStop(false, false), false);
    const book = parseTripBook({
      schemaVersion: 1,
      id: "next-trip",
      title: "測試",
      days: [
        {
          id: "d21",
          city: "milan",
          label: "21 Dec",
          title: "去佛羅倫斯",
          spots: [
            { id: "s1", name: "Poldi Pezzoli" },
            { id: "s2", name: "Santa Croce" },
          ],
          timeline: ["s1", "s2"],
        },
      ],
    });
    const day = book.days[0];
    const first = nextStop(day, {});
    assert.equal(first.next?.entry.index, 0);
    const later = nextStop(day, { [first.next!.key]: "10:00" });
    assert.equal(later.next?.entry.index, 1);
    assert.equal(later.next?.num, 2);
  });
});

describe("date-pill short labels", () => {
  it("restores a short title on middle days such as 藝術三角", () => {
    assert.equal(shortDayHint("藝術三角"), "藝術三角");
    assert.equal(shortDayHint("學院美術館"), "學院美術館");
    assert.equal(shortDayHint("Uffizi 同走廊"), "Uffizi");
    assert.equal(shortDayHint("大教堂同 Ghiberti"), "大教堂");
    const book = parseTripBook({
      schemaVersion: 1,
      id: "pill-trip",
      title: "測試",
      startDate: "2026-12-26",
      days: [
        { id: "d26", city: "madrid", label: "26 Dec", title: "Bargello 同飛馬德里", spots: [], timeline: [] },
        { id: "d27", city: "madrid", label: "27 Dec", title: "藝術三角", spots: [], timeline: [] },
        { id: "d28", city: "madrid", label: "28 Dec", title: "Bernabéu 同返香港", spots: [], timeline: [] },
      ],
    });
    const hints = cityChapters(book)[0].days.map((item) => item.hint);
    assert.deepEqual(hints, ["抵達", "藝術三角", "回程"]);
  });
});

describe("euro fixture regressions", () => {
  // Santa Croce hours: https://www.santacroceopera.it/organizza-la-visita/
  // Basilica-only on Santo Stefano: https://www.santacroceopera.it/en/news-events/basilica-of-santa-croce-open-days-new-timetable/
  // Bargello usual hours: https://bargellomusei.it/en/museum/museo-nazionale-del-bargello/

  it("keeps luggage after transfers without the Malpensa clock, and splits 24 Dec gardens", () => {
    const path = join(dirname(fileURLToPath(import.meta.url)), "../../fixtures/euro-2026-12.json");
    if (!existsSync(path)) return; // personal QA itinerary is not in the public repo
    const euro = parseTripBook(JSON.parse(readFileSync(path, "utf8")));
    const d18 = euro.days.find((day) => day.id === "dec18")!;
    const drop = d18.spots.find((spot) => /放行李/.test(spot.name))!;
    assert.equal(drop.name, "到達酒店後放行李");
    assert.match(drop.at || "", /轉車後到酒店先放行李|09:30/);
    const clock = displayStopTime(drop.at, daySchedule(d18).stops.find((stop) => stop.entryId === drop.id));
    assert.ok(!clock.includes("07:40"));
    const items = d18.rides.map((ride) => ride.mode);
    assert.ok(items.includes("飛機") && items.includes("火車"));
    const d21 = euro.days.find((day) => day.id === "dec21")!;
    const notice = (d21.callouts || []).map((item) => `${item.lead} ${item.text}`).join(" ");
    assert.match(notice, /聖十字聖殿|Santa Croce/);
    assert.match(notice, /25日（聖誕）全日關門|25日全日休館/);
    assert.match(notice, /16:30/);
    assert.ok(!/25–26日休館/.test(notice));
    assert.match(d21.leadHtml || "", /然後去聖十字/);
    assert.ok(!/下去聖十字教堂|下午去聖十字教堂/.test(d21.leadHtml || ""));
    const train = d18.rides.find((ride) => /Malpensa Express/.test(ride.detail || ""))!;
    assert.ok(!/抵達當日放輕，先放行李再慢慢行/.test(train.detail || ""));
    const d23 = euro.days.find((day) => day.id === "dec23")!;
    assert.equal((d23.callouts || [])[0]?.lead, "走廊約 14:00，單向；出口在碧提宮／波波里一側");
    assert.ok(!(d23.callouts || [])[0]?.text.includes("走廊約 14:00，單向；出口在碧提宮／波波里一側"));
    const corridor = d23.spots.find((spot) => /瓦薩里走廊/.test(spot.name))!;
    assert.equal(corridor.at, "14:00");
    const uffizi = d23.spots.find((spot) => /Uffizi/.test(spot.name))!;
    assert.match(d23.walkHtml || "", /全日留畀烏菲茲同瓦薩里走廊/);
    assert.ok(!(d23.walkHtml || "").includes("罵"));

    assert.equal(uffizi.callouts?.[0]?.lead, "14:00 走廊 · 勿留至 17:30");
    const d24 = euro.days.find((day) => day.id === "dec24")!;
    assert.equal(d24.startTime, "10:15");
    assert.ok(!/Boboli 約 15:30/.test(d24.leadHtml || ""));
    const d26 = euro.days.find((day) => day.id === "dec26")!;
    assert.ok(!/應該照常開放/.test(d26.leadHtml || ""));
    assert.match(d26.leadHtml, /離開佛羅倫斯、晚上到馬德里/);
    assert.match(d26.leadHtml, /星期六開放|平常時間/);
    assert.match(d26.leadHtml, /FLR/);
    assert.match(d26.leadHtml, /17:00 登機/);
    assert.match(d26.leadHtml, /所以跳過/);
    const flr = d26.rides.find((ride) => /FLR/.test(`${ride.to} ${ride.detail}`))!;
    assert.equal(flr.to, "FLR 機場");
    assert.ok(!(flr.to || "").includes("\u00a0") && !(flr.detail || "").includes("\u00a0"));

    assert.ok(d24.spots.some((spot) => /Boboli/.test(spot.name) && /15:30/.test(spot.hours || "")));
    assert.ok(d24.spots.some((spot) => /Pitti/.test(spot.name) && /17:30/.test(spot.hours || "")));
    assert.ok(!d24.spots.some((spot) => /Pitti/.test(spot.name) && /Boboli/.test(spot.name)));
  });
});

describe("noticeSupplement", () => {
  it("drops a collapsed lead that was repeated at the start of the body", () => {
    const lead = "走廊約 14:00，單向；出口在碧提宮／波波里一側";
    const text = `${lead} 唔好訂 10:15。出口在 Ammannati 庭院附近。`;
    assert.equal(noticeSupplement(lead, text), "唔好訂 10:15。出口在 Ammannati 庭院附近。");
    assert.equal(noticeSupplement(lead, "唔好訂 10:15。D19 提早 5 分鐘。"), "唔好訂 10:15。D19 提早 5 分鐘。");
    assert.equal(noticeSupplement(lead, lead), "");
  });
});

describe("shortStopName and Uffizi title lines", () => {
  it("shortens museum names and stacks the Uffizi ticket title", () => {
    assert.equal(shortStopName("Museo Poldi Pezzoli"), "Poldi Pezzoli");
    assert.equal(shortStopName("Grand Hotel Baglioni"), "Baglioni");
    assert.equal(shortStopName("Museo Nazionale del Bargello"), "Bargello");
    assert.equal(shortStopName("Basilica di Santa Croce"), "Santa Croce");
    assert.equal(shortStopName("Pinacoteca di Brera"), "Brera");
    assert.equal(shortStopName("Galleria degli Uffizi，五日通票 + 走廊"), "烏菲茲");
    assert.deepEqual(spotTitleLines("Galleria degli Uffizi，五日通票 + 走廊"), ["烏菲茲", "五日通票 + 走廊"]);
    assert.deepEqual(spotTitleLines("Museo Poldi Pezzoli"), ["Museo Poldi Pezzoli"]);
  });
});

describe("followNextStop viewport and clock", () => {
  const book = parseTripBook({
    schemaVersion: 1,
    id: "follow-trip",
    title: "測試",
    startDate: "2026-12-21",
    days: [
      {
        id: "d21",
        city: "milan",
        label: "21 Dec",
        title: "去佛羅倫斯",
        spots: [
          { id: "s1", name: "Museo Poldi Pezzoli", at: "10:00" },
          { id: "s2", name: "Basilica di Santa Croce", at: "15:00" },
        ],
        hotels: [{ id: "h1", name: "Grand Hotel Baglioni", at: "14:30" }],
        timeline: ["s1", "h1", "s2"],
      },
    ],
  });
  const day = book.days[0];

  it("skips a checked-in stop and, once a stop has left the screen, points to the following one", () => {
    const first = followNextStop(day, {});
    assert.equal(first?.name, "Museo Poldi Pezzoli");
    assert.equal(pinNextStop(true, Boolean(first)), false);
    const afterScroll = followNextStop(day, {}, ["s1"]);
    assert.equal(afterScroll?.name, "Grand Hotel Baglioni");
    assert.equal(shortStopName(afterScroll!.name), "Baglioni");
    const afterHotel = followNextStop(day, {}, ["s1", "h1"]);
    assert.equal(afterHotel?.name, "Basilica di Santa Croce");
    const afterCheckin = followNextStop(day, { [first!.key]: "10:05" }, []);
    assert.equal(afterCheckin?.name, "Grand Hotel Baglioni");
  });

  it("on a travel day jumps by clock to the real next stop when later starts are already reached", () => {
    const afternoon = new Date("2026-12-21T15:30:00+08:00");
    const jumped = followNextStop(day, {}, [], { now: afternoon, useClock: true });
    assert.equal(jumped?.name, "Basilica di Santa Croce");
    const morning = new Date("2026-12-21T10:30:00+08:00");
    const stillFirst = followNextStop(day, {}, [], { now: morning, useClock: true });
    assert.equal(stillFirst?.name, "Museo Poldi Pezzoli");
  });
});
