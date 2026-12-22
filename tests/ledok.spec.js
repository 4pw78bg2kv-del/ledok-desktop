// Prüft die wichtigsten Abläufe von LeDoK im Browser.
// Verschlüsseln dauert absichtlich (PBKDF2), deshalb warten die Prüfungen dort länger.
// Jeder Test beginnt mit leerem Browser-Speicher. Ein Test schlägt auch fehl, wenn die Seite einen JavaScript-Fehler wirft.
"use strict";
const { test, expect } = require("@playwright/test");
const path = require("path");

const URL = "file://" + path.join(__dirname, "..", "app", "LeDoK.html");
const PW = "Testpasswort123";

test.beforeEach(async ({ page }, info) => {
  info.fehler = [];
  page.on("pageerror", (e) => info.fehler.push(e.message));
  page.on("dialog", (d) => d.dismiss());
});
test.afterEach(async ({}, info) => {
  expect(info.fehler, "JavaScript-Fehler auf der Seite").toEqual([]);
});

async function neueKlasse(page, { rolle = "kl", demo = true } = {}) {
  await page.goto(URL);
  await page.click('[data-act="startNew"]');
  if (rolle === "fl") await page.check('input[name=rolle][value="fl"]');
  await page.fill("#pw1", PW);
  await page.fill("#pw2", PW);
  if (rolle === "kl") await page.setChecked("#demo", demo);
  await page.click('#setupForm button[type="submit"]');
  // Ohne Schulschlüssel fragt der Dialog einmal nach; ein zweites „Starten“ beginnt ohne.
  await expect(page.locator("#err2")).toContainText("Schulschlüssel");
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
}

test("Startbildschirm lädt ohne Fehler @handy", async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator("h1", { hasText: "LeDoK" })).toBeVisible();
  await expect(page.locator('[data-act="startNew"]')).toBeVisible();
  await expect(page.locator("#verTag")).toContainText("Version");
});

test("Passwort-Regeln beim Anlegen", async ({ page }) => {
  await page.goto(URL);
  await page.click('[data-act="startNew"]');
  await page.fill("#pw1", "kurz");
  await page.fill("#pw2", "kurz");
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("#err2")).toContainText("mindestens 8 Zeichen");
  await page.fill("#pw1", PW);
  await page.fill("#pw2", PW + "x");
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("#err2")).toContainText("stimmen nicht überein");
});

test("Beispielklasse: alle Tabs und Einstellungen öffnen @handy", async ({ page }) => {
  await neueKlasse(page);
  const tabs = page.locator("nav.tabs button");
  const n = await tabs.count();
  expect(n).toBeGreaterThan(3);
  for (let i = 0; i < n; i++) {
    await tabs.nth(i).click();
    await expect(tabs.nth(i)).toHaveClass(/on/);
  }
  await page.click('[data-act="tab"][data-v="einst"]');
  const sek = page.locator("nav.snav button");
  const m = await sek.count();
  expect(m).toBeGreaterThan(3);
  for (let i = 0; i < m; i++) {
    await sek.nth(i).click();
    await expect(sek.nth(i)).toHaveClass(/on/);
  }
  await page.keyboard.press("?");
  await expect(page.locator(".hilfe h2", { hasText: "Hilfe" })).toBeVisible();
});

test("Einstellungen: Bereiche in Gruppen, aktiver Bereich markiert @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.click('[data-act="tab"][data-v="einst"]');
  await expect(page.locator("nav.snav .sgl")).toHaveText(["Klasse & Team", "Schuljahr & Zeit", "Bewerten & Dokumente", "Programm"]);
  await expect(page.locator("nav.snav button")).toHaveCount(10);
  await expect(page.locator('nav.snav [data-v="pakete"]')).toHaveCount(0);
  await page.click('nav.snav [data-v="ferien"]');
  await expect(page.locator('nav.snav button[aria-current="page"]')).toHaveAttribute("data-v", "ferien");
  await expect(page.locator(".sgrp", { hasText: "Schuljahr & Zeit" }).locator("button.on")).toHaveCount(1);
  // Über die Schnellsuche landet man im selben Bereich
  await page.click('[data-act="suche"]');
  await page.keyboard.type("Textbausteine");
  await page.keyboard.press("Enter");
  await expect(page.locator('nav.snav button.on')).toHaveAttribute("data-v", "bausteine");
});

test("Hilfe bietet die Bedienungsanleitung als Word-Datei an", async ({ page }) => {
  await neueKlasse(page);
  await page.keyboard.press("?");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-act="anleitungLaden"]')]);
  const version = await page.evaluate(() => APP_VERSION);
  expect(dl.suggestedFilename()).toBe(`LeDoK-Bedienungsanleitung-${version}.docx`);
  const datei = require("fs").readFileSync(await dl.path());
  expect(datei.slice(0, 2).toString()).toBe("PK");
  const sha = await page.evaluate(() => document.getElementById("anleitung-docx").dataset.sha256);
  expect(require("crypto").createHash("sha256").update(datei).digest("hex")).toBe(sha);
});

test("Hilfe ist vollständig und öffnet beim passenden Kapitel", async ({ page }) => {
  await neueKlasse(page);
  // „?“ auf Listen springt zum Kapitel Listen, „zurück“ führt wieder hin
  await page.click('nav.tabs [data-v="listen"]');
  await page.keyboard.press("?");
  await expect(page.locator("#h-listen")).toBeInViewport();
  await page.click('[data-act="hilfeZurueck"]');
  expect(await page.evaluate(() => UI.tab)).toBe("listen");
  // aus einer Einstellungsseite heraus
  await page.click('[data-act="tab"][data-v="daten"]');
  await page.click('.hilfebtn');
  await expect(page.locator("#h-schutz")).toBeInViewport();
  await page.click('[data-act="hilfeZurueck"]');
  expect(await page.evaluate(() => [UI.tab, UI.einst])).toEqual(["einst", "daten"]);
  // Jede Erfassungsart und die wichtigsten Funktionen kommen in der Hilfe vor
  await page.keyboard.press("?");
  const text = await page.locator(".hilfe").innerText();
  const modi = await page.evaluate(() => ERF_MODI.map((m) => m[1]));
  for (const m of modi) expect(text, `Erfassungsart ${m}`).toContain(m);
  for (const w of ["LEG-Planer", "Förderplan", "Sichtschutz", "Datenprüfung", "Lern-App"]) expect(text).toContain(w);
  expect(text).not.toContain("vier Modi");
});

test("LEG-Phase: Assistent und Karte auf Heute", async ({ page }) => {
  await neueKlasse(page);
  // Zeitfenster: sieben Wochen vor den Frühjahrsferien, nur im 1. Halbjahr
  const fenster = await page.evaluate(() => {
    S.meta.schuljahr = "2026/27"; S.meta.halbjahr = 1;
    const r = [legPhaseEnde(), legPhaseAktiv("2027-01-15"), legPhaseAktiv("2026-11-02"), legPhaseAktiv("2027-02-08")];
    S.meta.halbjahr = 2; r.push(legPhaseAktiv("2027-01-15")); S.meta.halbjahr = 1;
    return r;
  });
  expect(fenster).toEqual(["2027-02-08", true, false, false, false]);
  await page.click('nav.tabs [data-v="export"]');
  await page.click('[data-act="tab"][data-v="legphase"]');
  await expect(page.locator("h2", { hasText: "LEG-Phase" })).toBeVisible();
  await expect(page.locator(".sjstep")).toHaveCount(9);
  await expect(page.locator(".sjstep").first()).toContainText("Datenlage");
  await page.locator('[data-chg="legCheck"][data-v="datenlage"]').check();
  await expect(page.locator("h2 + .muted")).toContainText("1 von 9");
  expect(await page.evaluate(() => S.meta.legCheck["2026/27-1"].datenlage)).toBe(true);
  // „Zur Fokuswoche“ springt in die Erfassung
  await page.click('[data-act="legModus"][data-v="asv"]');
  expect(await page.evaluate(() => [UI.tab, UI.mode])).toEqual(["erfassen", "asv"]);
  // Karte auf Heute lässt sich zeichnen
  const karte = await page.evaluate(() => legPhaseCard("2027-01-15"));
  expect(karte).toContain("LEG-Phase");
  expect(karte).toContain("Assistent öffnen");
});

test("Elterngespräch: Protokoll, Vereinbarungen auf Heute und in den Förderplan", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { UI.kind = S.kinder[0].id; UI.tab = "kind"; render(); });
  await page.click('[data-act="gesprNeu"]');
  await page.fill("#gfAnlass", "Sorge der Eltern");
  await page.fill("#gfInhalt", "Lesen fällt <b>schwer</b>.");
  const heute = await page.evaluate(() => today());
  await page.locator(".gvText").first().fill("täglich 10 Minuten lesen");
  await page.locator(".gvWer").first().fill("Eltern");
  await page.locator(".gvBis").first().fill(heute);
  await page.click('#gf button[type="submit"]');
  const n = await page.evaluate(() => S.notizen.filter((x) => x.g).pop());
  expect(n.kat).toBe("Elterngespräch");
  expect(n.g.vereinb).toHaveLength(1);
  expect(n.text).toContain("täglich 10 Minuten lesen");
  // fällige Vereinbarung auf Heute
  await page.click('nav.tabs [data-v="heute"]');
  await expect(page.locator("#vereinbHeute")).toContainText("täglich 10 Minuten lesen");
  // in den Förderplan übernehmen
  await page.evaluate(() => { UI.tab = "kind"; render(); });
  await page.click('[data-act="gesprFp"]');
  expect(await page.evaluate((k) => S.foerderplaene[k].ziele.map((z) => z.text), n.k)).toContain("täglich 10 Minuten lesen");
  // erledigt abhaken: verschwindet von Heute
  await page.locator('[data-chg="gesprOk"]').first().check();
  await page.click('nav.tabs [data-v="heute"]');
  await expect(page.locator("#vereinbHeute")).toHaveCount(0);
  // Druck ohne HTML aus der Eingabe
  const html = await page.evaluate(() => gesprSeite(S.notizen.find((x) => x.g)));
  expect(html).toContain("&lt;b&gt;schwer");
  // Bereinigung beim Einlesen
  const g = await page.evaluate(() => gesprBereinigen({ d: "kaputt", vereinb: [{ text: "x", bis: "<script>" }, { text: "" }], anlass: 5 }));
  expect(g).toEqual(expect.objectContaining({ d: "", anlass: "" }));
  expect(g.vereinb).toHaveLength(1);
  expect(g.vereinb[0].bis).toBe("");
});

test("Datenschutz-Steckbrief: ohne Schülerdaten, mit Fachlehrkräften und Schutzangaben", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { S.meta.schule = "GS Musterstadt"; S.meta.fachlehrer.push({ id: "fl1", name: "Frau <i>Test</i>", faecher: ["Sport"], asv: false, namen: false, kinder: [], alle: true }); });
  await page.click('[data-act="tab"][data-v="daten"]');
  await page.click('[data-act="printSteckbrief"]');
  const vorschau = page.locator("#dlg");
  await expect(vorschau).toContainText("Datenschutz-Steckbrief LeDoK");
  await expect(vorschau).toContainText("GS Musterstadt");
  await expect(vorschau).toContainText("Frau <i>Test</i> (Sport, nur Kürzel)");
  await expect(vorschau).toContainText("AES-256-GCM");
  const html = await page.evaluate(() => steckbriefSeite());
  const namen = await page.evaluate(() => S.kinder.map((k) => k.vorname).filter(Boolean));
  for (const n of namen) expect(html).not.toContain(n);
  expect(html).not.toMatch(/undefined|NaN/);
});

test("Zeugnis-Assistent: Schritte, offene Berichte und Karte im 2. Halbjahr", async ({ page }) => {
  await neueKlasse(page);
  const r = await page.evaluate(() => {
    S.meta.schuljahr = "2026/27"; S.meta.halbjahr = 2;
    const x = [zeugnisEnde(), zeugnisAktiv("2027-07-01"), zeugnisAktiv("2027-04-20")];
    S.meta.halbjahr = 1; x.push(zeugnisAktiv("2027-01-20")); S.meta.halbjahr = 2; render();
    return x;
  });
  expect(r).toEqual(["2027-07-30", true, false, false]);
  await page.click('nav.tabs [data-v="export"]');
  await page.click('[data-act="tab"][data-v="zeugnis"]');
  await expect(page.locator(".sjstep")).toHaveCount(8);
  await expect(page.locator(".sjstep").nth(2)).toContainText("0 von");
  // ein Kind ohne überarbeiteten Bericht öffnet den Bericht
  await page.locator('[data-act="goBericht"]').first().click();
  expect(await page.evaluate(() => [UI.tab, UI.expTab])).toEqual(["kind", "bericht"]);
  await page.evaluate(() => { UI.tab = "zeugnis"; render(); });
  await page.locator('[data-chg="zeugnisCheck"][data-v="asv"]').check();
  expect(await page.evaluate(() => S.meta.zeugnisCheck["2026/27-2"].asv)).toBe(true);
  expect(await page.evaluate(() => zeugnisCard("2027-07-01"))).toContain("Berichten überarbeitet");
});

test("Erste Schritte: Karte für neue Klassen, haken sich selbst ab und lässt sich ausblenden", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  await page.evaluate(() => { S.kinder.push({ id: "S01", vorname: "", jgst: 1, gruppe: "" }); render(); });
  const karte = page.locator("#einstiegHeute");
  await expect(karte).toContainText("Erste Schritte");
  await expect(karte).toContainText("0 von 6");
  await page.click('[data-act="jgstOk"]');
  await expect(karte).toContainText("1 von 6");
  await page.evaluate(() => { S.kinder[0].gruppe = "A"; render(); });
  await expect(karte).toContainText("2 von 6");
  await page.click('[data-act="einstiegAus"]');
  await expect(karte).toHaveCount(0);
  expect(await page.evaluate(() => ansichtAn("karte:einstieg"))).toBe(false);
});

test("Aufbewahrung: früheres Schuljahr löschen und Kopie prüfen", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => {
    S.meta.schuljahr = "2026/27";
    const k = S.kinder[0].id, c = S.eintraege[0].c;
    S.eintraege.push({ t: Date.now(), d: "2025-10-10", k, c, w: 5, q: "b" });
    S.notizen.push({ id: "nalt", k, ts: "2025-10-11T10:00:00.000Z", kat: "Allgemein", text: "alt" });
    S.texte[k + "|2025/26|2"] = { bericht: "alter Bericht" };
    render();
  });
  await page.click('[data-act="tab"][data-v="daten"]');
  const karte = page.locator("#aufbCard");
  await expect(karte).toContainText("2025/26");
  await expect(karte).toContainText("1 Bewertung · 1 Notiz · 1 Text");
  const vorher = await page.evaluate(() => S.eintraege.length);
  await page.click('[data-act="sjLoeschen"][data-v="2025/26"]');
  await page.fill("#msgTipp", "LÖSCHEN");
  await page.click("#msgJa");
  await expect(karte).toContainText("Keine Daten aus früheren Schuljahren");
  const nachher = await page.evaluate(() => [S.eintraege.length, S.notizen.some((n) => n.id === "nalt"), Object.keys(S.texte).some((x) => x.includes("2025/26"))]);
  expect(nachher).toEqual([vorher - 1, false, false]);
  // Kopie prüfen: eigene Kopie herunterladen und zur Probe öffnen
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-act="backup"]')]);
  const datei = await dl.path();
  const [wahl] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-act="kopiePruefen"]')]);
  await wahl.setFiles(datei);
  await page.fill("#pfpw", PW);
  await page.click('#pf button[type="submit"]');
  await expect(page.locator("#dlgMsg")).toContainText("lässt sich wiederherstellen", { timeout: 30000 });
  expect(await page.evaluate(() => !!S.meta.kopieGeprueft)).toBe(true);
});

test("Auskunft, Geburtstage und Hausaufgabenblatt", async ({ page }) => {
  await neueKlasse(page);
  // Auskunft: alle Daten eines Kindes, nichts von anderen Kindern
  const r = await page.evaluate(() => {
    const k = S.kinder[0], k2 = S.kinder[1];
    S.notizen.push({ id: "nx", k: k2.id, ts: new Date().toISOString(), kat: "Allgemein", text: "NUR-FUER-K2" });
    S.notizen.push({ id: "ny", k: k.id, ts: new Date().toISOString(), kat: "Allgemein", text: "<b>fett</b>" });
    const html = auskunftSeite(k);
    return { html, n: S.eintraege.filter((e) => e.k === k.id).length };
  });
  expect(r.html).toContain(`Bewertungen (${r.n})`);
  expect(r.html).not.toContain("NUR-FUER-K2");
  expect(r.html).toContain("&lt;b&gt;fett");
  expect(r.html).not.toMatch(/undefined|NaN/);
  await page.evaluate(() => { UI.kind = S.kinder[0].id; UI.tab = "kind"; render(); });
  await page.click('[data-act="printAuskunft"]');
  await expect(page.locator("#dlg")).toContainText("Auskunft über gespeicherte Daten");
  await page.keyboard.press("Escape");
  // Geburtstage: heute und in drei Tagen, 29. Februar im Nicht-Schaltjahr am 28.
  const g = await page.evaluate(() => {
    S.kinder[0].geburt = "2019-03-05"; S.kinder[1].geburt = "2018-03-08"; S.kinder[2].geburt = "2020-02-29";
    return [geburtstage("2027-03-05").map((x) => [x.k.id, x.d, x.alter]), geburtstage("2027-02-28").map((x) => x.d)];
  });
  expect(g[0][0][1]).toBe("2027-03-05");
  expect(g[0][0][2]).toBe(8);
  expect(g[0].map((x) => x[1])).toContain("2027-03-08");
  expect(g[1]).toContain("2027-02-28");
  // Hausaufgaben der Woche
  const ha = await page.evaluate(() => {
    S.klassenbuch.push({ id: "kbx", d: "2027-03-01", std: 1, fach: "Deutsch", thema: "", ha: "Lesebuch S. 12", n: "", lz: [] });
    return kbHausaufgabenSeite("2027-03-01");
  });
  expect(ha).toContain("Lesebuch S. 12");
  expect(ha).toContain("Montag");
});

test("Klassenliste einlesen: aus Excel eingefügt, Spalten erkannt, Doppelte übersprungen", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  await page.evaluate(() => { S.kinder.push({ id: "S01", vorname: "Lena", nachname: "Muster", jgst: 1, gruppe: "A", pronomen: "", klasse: "", faecherNur: [] }); render(); });
  await page.click('[data-act="tab"][data-v="klasse"]');
  if (await page.locator("#klPw, .klasse-sperre input[type=password]").count()) await page.locator("#klPw, .klasse-sperre input[type=password]").first().fill(PW);
  await page.evaluate(() => klasseImportDialog());
  await page.fill("#klText", "Rufname\tFamilienname\tGeburtsdatum\tJgst.\tKlasse\tGeschlecht\nLena\tMuster\t03.05.2019\t2\t2a\tw\nTim\tBeispiel\t17.11.2018\t2\t2a\tm\n<img src=x>\tX\t1.1.20\t9\t\t");
  await page.click('#klf button[type="submit"]');
  await expect(page.locator("#klv")).toContainText("Überschrift erkannt");
  await expect(page.locator("#klv")).toContainText("schon vorhanden");
  await page.check("#klGeb");
  await page.click('#klv button[type="submit"]');
  await expect(page.locator("#dlgMsg")).toContainText("2 Kinder angelegt");
  const k = await page.evaluate(() => S.kinder.map((x) => [x.vorname, x.nachname || "", x.geburt || "", x.jgst, x.klasse, x.pronomen]));
  expect(k).toHaveLength(3);
  expect(k[1]).toEqual(["Tim", "", "2018-11-17", 2, "2a", "er"]);
  expect(k[2][0]).toBe("<img src=x>");
  expect(k[2][2]).toBe("2020-01-01");
  expect(k[2][3]).toBe(1);
  // Datumsformate
  expect(await page.evaluate(() => [klDatum("2019-5-3"), klDatum("31.02.2019"), klDatum("x")])).toEqual(["2019-05-03", "", ""]);
});

test("Papierkorb: Kind, Notiz und Probe zurückholen, nach 30 Tagen weg", async ({ page }) => {
  await neueKlasse(page);
  const vorher = await page.evaluate(() => { const k = S.kinder[0]; return { id: k.id, n: S.eintraege.filter((e) => e.k === k.id).length, kinder: S.kinder.length }; });
  await page.evaluate((id) => { UI.tab = "einst"; UI.einst = "klasse"; UI.klasseOffen = true; render(); }, vorher.id);
  await page.click(`[data-act="delKid"][data-v="${vorher.id}"]`);
  await page.click("#msgJa");
  await expect.poll(() => page.evaluate(() => S.kinder.length)).toBe(vorher.kinder - 1);
  await page.click('[data-act="tab"][data-v="daten"]');
  await expect(page.locator("#pkCard")).toContainText("Kind:");
  await page.locator('#pkCard [data-act="pkZurueck"]').first().click();
  const nachher = await page.evaluate((id) => ({ da: !!kidById(id), n: S.eintraege.filter((e) => e.k === id).length, pk: S.papierkorb.length }), vorher.id);
  expect(nachher).toEqual({ da: true, n: vorher.n, pk: 0 });
  // Notiz
  await page.evaluate(() => { const n = S.notizen[0]; inPapierkorb("notiz", "x", { notiz: n }); S.notizen = S.notizen.filter((x) => x !== n); render(); });
  const nn = await page.evaluate(() => S.notizen.length);
  await page.locator('#pkCard [data-act="pkZurueck"]').first().click();
  expect(await page.evaluate(() => S.notizen.length)).toBe(nn + 1);
  // Bereinigung: alte und kaputte Einträge fallen weg
  const r = await page.evaluate(() => papierkorbBereinigen([
    { id: "a1", art: "notiz", ts: new Date(Date.now() - 31 * 864e5).toISOString(), titel: "alt", d: { notiz: S.notizen[0] } },
    { id: "a2", art: "boese", ts: new Date().toISOString(), d: {} },
    { id: "a3", art: "kind", ts: new Date().toISOString(), titel: "t", d: { kind: { id: "<x>" } } },
    { id: "a4", art: "notiz", ts: new Date().toISOString(), titel: "neu", d: { notiz: S.notizen[0] } }]).map((x) => x.titel));
  expect(r).toEqual(["neu"]);
});

test("Notenbuch: Noten eintragen, Gewichtung, Probennoten und Übertritt", async ({ page }) => {
  await neueKlasse(page);
  const ids = await page.evaluate(() => { const K = S.kinder.filter((k) => !k.faecherNur.length).slice(0, 3); K.forEach((k) => { k.jgst = 4; k.klasse = ""; }); save(); return K.map((k) => k.id); });
  const [a, b, c] = ids;
  await page.click('nav.tabs [data-v="erfassen"]');
  await page.click('[data-act="mode"][data-v="noten"]');
  await page.click('[data-act="nFach"][data-v="Deutsch"]');
  // schriftliche Note mit falscher Eingabe
  await page.click('[data-act="nNeu"][data-v="s"]');
  await page.fill("#nT", "Probe Wortarten");
  await page.fill(`.nW[data-k="${a}"]`, "2");
  await page.fill(`.nW[data-k="${b}"]`, "3");
  await page.fill(`.nW[data-k="${c}"]`, "7");
  await page.click('[data-act="nSpeichern"]');
  await expect(page.locator("#dlgMsg")).toContainText("1 bis 6");
  await page.keyboard.press("Escape");
  await page.fill(`.nW[data-k="${c}"]`, "3");
  await page.click('[data-act="nSpeichern"]');
  // mündliche Note
  await page.click('[data-act="nNeu"][data-v="m"]');
  await page.fill(`.nW[data-k="${a}"]`, "1");
  await page.click('[data-act="nSpeichern"]');
  await expect(page.locator("#notenbuch table")).toContainText("Probe Wortarten");
  expect(await page.evaluate((k) => +notenSchnitt(k, "Deutsch").ges.toFixed(3), a)).toBe(1.667);
  // Gewichtung 1 : 1 → genau 1,5, Grenzfall
  await page.fill('[data-chg="nGewicht"][data-f="Deutsch"]', "1");
  await page.locator('[data-chg="nGewicht"][data-f="Deutsch"]').dispatchEvent("change");
  expect(await page.evaluate((k) => notenVorschlag(k, "Deutsch"), a)).toMatchObject({ note: 2, grenz: true });
  await page.fill(`.nFest[data-k="${a}"]`, "1");
  await page.locator(`.nFest[data-k="${a}"]`).dispatchEvent("change");
  expect(await page.evaluate((k) => S.noten.fest[k].Deutsch, a)).toBe(1);
  // Probennoten über den Notenschlüssel
  const pid = await page.evaluate(([a, b, c]) => {
    const r = S.raster.find((x) => x.fach === "Mathematik");
    const p = { id: "ptest", name: "Probe Zahlenraum", datum: today(), fach: "Mathematik", jg: "alle", art: "prozent", items: [{ c: r.id }], werte: { [a]: { [r.id]: 100 }, [b]: { [r.id]: 85 }, [c]: { [r.id]: 50 } }, fehlt: {} };
    S.proben.push(p); UI.mode = "lzk"; UI.pAnsicht = "auswertung"; UI.pSel = p.id; render(); return p.id;
  }, ids);
  await expect(page.locator("#probeNoten")).toContainText("Notenspiegel");
  await page.click(`[data-act="pNoten"][data-v="${pid}"]`);
  await page.click(`[data-act="pNoten"][data-v="${pid}"]`);
  const m = await page.evaluate(() => S.noten.reihen.filter((r) => r.p === "ptest").map((r) => r.w));
  expect(m).toEqual([{ [a]: 1, [b]: 2, [c]: 4 }]);
  // Übertritt: Deutsch a=1 (fest), b=3, c=3 · Mathe 1/2/4 · HSU je 2
  await page.evaluate((ids) => { S.noten.reihen.push({ id: "nhsu", fach: "HSU", art: "s", d: today(), t: "HSU", p: "", w: Object.fromEntries(ids.map((k) => [k, 2])) }); }, ids);
  await page.click('[data-act="nZeig"]');
  await page.click('[data-act="nAnsicht"][data-v="uebertritt"]');
  const zeilen = page.locator("#notenbuch tr");
  await expect(zeilen.filter({ hasText: "1,33" })).toContainText("Gymnasium");
  await expect(zeilen.filter({ hasText: "2,33" })).toContainText("Gymnasium");
  await expect(zeilen.filter({ hasText: c })).toContainText("3,00");
  await expect(zeilen.filter({ hasText: c })).toContainText("Mittelschule");
  // Kind löschen nimmt seine Noten mit, Bereinigung verwirft Unsinn
  const rest = await page.evaluate((k) => { kindLoeschen(k); return S.noten.reihen.some((r) => r.w[k] != null); }, c);
  expect(rest).toBe(false);
  const ber = await page.evaluate(() => notenBereinigen({ reihen: [{ id: "x1", fach: "Deutsch", art: "m", d: "2026-10-01", t: "ok", w: { S01: "2,5", S02: 9, "<b>": 1 } }, { id: "<x>", fach: "D", w: {} }], fest: { S01: { Deutsch: 2.5, Mathematik: 3 } } }));
  expect(ber).toEqual({ reihen: [{ id: "x1", fach: "Deutsch", art: "m", d: "2026-10-01", t: "ok", p: "", w: { S01: 2.5 } }], fest: { S01: { Mathematik: 3 } } });
});

test("Erfassen speichert eine Bewertung", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="erfassen"]');
  const vorher = await page.evaluate(() => S.eintraege.length);
  const knopf = page.locator('[data-act="rate"]').first();
  await expect(knopf).toBeVisible();
  await knopf.click();
  expect(await page.evaluate(() => S.eintraege.length)).toBe(vorher + 1);
});

test("Lern-App: Ergebnisse mit Prozent oder Wert eintragen und als Quelle kennzeichnen @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="erfassen"]');
  await page.click('[data-act="mode"][data-v="app"]');
  await page.fill('[data-chg="lernApp"]', "ANTON");
  await page.locator('[data-chg="lernApp"]').press("Tab");
  await page.fill('[data-chg="lernUebung"]', "Einmaleins mit 7");
  await page.locator('[data-chg="lernUebung"]').press("Tab");
  const vorher = await page.evaluate(() => S.eintraege.length);
  const erste = page.locator('[data-chg="appPct"]').first();
  const kid = await erste.getAttribute("data-k");
  await erste.fill("80");
  await erste.press("Enter");
  const e = await page.evaluate((k) => S.eintraege.filter((x) => x.k === k && x.q === "a").pop(), kid);
  expect(e).toMatchObject({ w: 7, q: "a", n: "ANTON · Einmaleins mit 7: 80 %" });
  expect(await page.evaluate(() => S.eintraege.length)).toBe(vorher + 1);
  expect(await page.evaluate(() => S.meta.lernApps)).toEqual(["ANTON"]);
  // Der Fokus springt zum nächsten Kind; ein Wert 1–9 ersetzt das Ergebnis desselben Tages.
  await expect(page.locator('[data-chg="appPct"]').nth(1)).toBeFocused();
  await page.locator(`#kid-${kid} [data-act="rate"][data-w="5"]`).click();
  expect(await page.evaluate((k) => S.eintraege.filter((x) => x.k === k && x.q === "a").map((x) => [x.w, x.n]), kid)).toEqual([[5, "ANTON · Einmaleins mit 7"]]);
  // Eine Beobachtung am selben Tag bleibt davon getrennt.
  await page.click('[data-act="mode"][data-v="beob"]');
  const komp = await page.evaluate(() => UI.komp);
  await expect(page.locator(`#kid-${kid} [data-act="rate"].sel`)).toHaveCount(await page.evaluate(({ k, c }) => (S.eintraege.some((x) => x.k === k && x.c === c && x.d === UI.datum && x.q !== "a") ? 1 : 0), { k: kid, c: komp }));
  // Quelle „Lern-App“ in den Einträgen des Kindes und in Dateien aus anderen Versionen.
  await page.click('[data-act="mode"][data-v="app"]');
  await page.locator(`#kid-${kid} [data-act="hist"]`).click();
  await expect(page.locator("#dlg")).toContainText("Lern-App");
  expect(await page.evaluate(() => eintragOk({ t: 1, d: "2026-10-01", k: "S01", c: "X", w: 5, q: "a", n: "" }))).toMatchObject({ q: "a" });
  expect(await page.evaluate(() => QUELLE.a)).toBe("Lern-App");
  await page.click('#dlg [data-act="closeDlg"]');
  await page.fill('[data-chg="appPct"] >> nth=2', "120");
  await page.locator('[data-chg="appPct"] >> nth=2').press("Enter");
  await expect(page.getByText("Bitte eine Zahl von 0 bis 100 eintragen.")).toBeVisible();
  expect(await page.locator('[data-chg="appPct"] >> nth=2').inputValue()).toBe("");
});

test("Heute: Karten in Bereichen, Bereiche zuklappen und Sicherung nur bei Fälligkeit", async ({ page }) => {
  // Fester Schultag: In langen Ferien lägen die letzten Bewertungen der Beispielklasse mehr als drei Wochen zurück
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00"));
  await neueKlasse(page);
  const bereiche = page.locator("section.hsek");
  await expect(bereiche.locator(".hsek-k")).toHaveText([/Jetzt im Unterricht/, /Lernstand im Blick/, /Organisation/]);
  await expect(page.locator('section[data-sek="lernstand"] .hcard', { hasText: "Größte Schwierigkeiten" })).toBeVisible();
  await expect(page.locator('section[data-sek="orga"] .hcard', { hasText: "Offene Listen" })).toBeVisible();
  // Größte Schwierigkeiten zeigt zuerst 4 Kinder, auf Wunsch bis zu 8.
  const prob = page.locator(".hcard", { hasText: "Größte Schwierigkeiten" });
  await expect(prob.locator(".prow")).toHaveCount(4);
  await prob.locator('[data-act="probAlle"]').click();
  await expect(prob.locator(".prow")).toHaveCount(8);
  // Zuklappen bleibt gespeichert.
  await page.click('[data-act="heuteSek"][data-v="lernstand"]');
  await expect(page.locator('section[data-sek="lernstand"] .hcard')).toHaveCount(0);
  await expect(page.locator('section[data-sek="lernstand"]')).toContainText("zugeklappt");
  expect(await page.evaluate(() => S.meta.heuteZu)).toEqual({ lernstand: true });
  await page.click('nav.tabs [data-v="uebersicht"]');
  await page.click('nav.tabs [data-v="heute"]');
  await expect(page.locator('section[data-sek="lernstand"] .hcard')).toHaveCount(0);
  await page.click('[data-act="heuteSek"][data-v="lernstand"]');
  await expect(page.locator('section[data-sek="lernstand"] .hcard').first()).toBeVisible();
  // Sicherung: Hinweis nur, solange sie fällig ist.
  await expect(page.locator("#sicherungHeute")).toBeVisible();
  await page.evaluate(() => { S.meta.lastBackup = new Date().toISOString(); render(); });
  await expect(page.locator("#sicherungHeute")).toHaveCount(0);
});

test("Ansicht: Reiter, Erfassen-Arten, Listen und Karten aus- und wieder einblenden @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="ansicht"]');
  const sw = (id) => page.locator(`[data-chg="ansichtSw"][data-v="${id}"]`);
  await expect(sw("tab:heute")).toBeDisabled();
  // Reiter Klassenbuch ausblenden: verschwindet aus der Leiste, aus der Schnellsuche und mit ihm die Karte auf „Heute“.
  await sw("tab:klassenbuch").uncheck();
  await expect(page.locator('nav.tabs [data-v="klassenbuch"]')).toHaveCount(0);
  expect(await page.evaluate(() => S.meta.aus)).toEqual(["tab:klassenbuch"]);
  expect(await page.evaluate(() => sucheQuellen().some((q) => q.art === "Bereich" && q.text === "Klassenbuch"))).toBe(false);
  await expect(page.locator('[data-chg="ansichtSw"][data-v="karte:klassenbuch"]').locator("xpath=..")).toContainText("ausgeblendet, weil");
  // Erfassen: Probe ausblenden, die letzte Art bleibt immer sichtbar.
  for (const m of ["fokus", "asv", "lzk", "noten", "app"]) await sw("mode:" + m).uncheck();
  await expect(sw("mode:beob")).toBeDisabled();
  // Listen: Klassenkasse ausblenden; sind alle Bereiche weg, verschwindet der Reiter.
  await sw("liste:kasse").uncheck();
  // Karte „Wenig beobachtet“ ausblenden.
  await sw("karte:wenig").uncheck();
  await page.click('nav.tabs [data-v="heute"]');
  await expect(page.locator(".hcard", { hasText: "Wenig beobachtet" })).toHaveCount(0);
  await expect(page.locator(".hcard", { hasText: "Klassenbuch" })).toHaveCount(0);
  await page.click('nav.tabs [data-v="erfassen"]');
  await expect(page.locator('[data-act="mode"]')).toHaveText(["Beobachtung"]);
  await page.click('nav.tabs [data-v="listen"]');
  await expect(page.locator('[data-act="lTab"][data-v="kasse"]')).toHaveCount(0);
  await expect(page.locator('[data-act="lTab"][data-v="listen"]')).toBeVisible();
  // Ein Link aus einem anderen Bereich führt trotzdem zum ausgeblendeten Modus.
  await page.evaluate(() => ACT.goFokus({ dataset: { v: "A" } }));
  await expect(page.locator('[data-act="mode"][data-v="fokus"]')).toHaveClass(/on/);
  await page.click('nav.tabs [data-v="heute"]');
  await page.click('nav.tabs [data-v="erfassen"]');
  await expect(page.locator('[data-act="mode"]')).toHaveText(["Beobachtung"]);
  // Alle Listen aus → Reiter weg; alles wieder einblenden.
  await page.evaluate(() => { S.meta.aus = [...S.meta.aus, ...LISTEN_TABS.map(([k]) => "liste:" + k)]; UI.tab = "heute"; render(); });
  await expect(page.locator('nav.tabs [data-v="listen"]')).toHaveCount(0);
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="ansicht"]');
  await page.click('[data-act="ansichtAlle"]');
  expect(await page.evaluate(() => S.meta.aus)).toEqual([]);
  await expect(page.locator("nav.tabs button")).toHaveCount(7);
  // Fremde Werte in S.meta.aus werden ignoriert.
  expect(await page.evaluate(() => { S.meta.aus = ["tab:<b>", 5, "karte:wenig"]; return ausListe(); })).toEqual(["karte:wenig"]);
});

test("Daten bleiben verschlüsselt erhalten und öffnen nur mit dem Passwort", async ({ page }) => {
  await neueKlasse(page);
  const kinder = await page.evaluate(() => S.kinder.length);
  expect(kinder).toBeGreaterThan(0);
  await page.evaluate(() => saveNow());
  const roh = await page.evaluate(() => localStorage.getItem(STORE_KEY));
  expect(roh).toBeTruthy();
  expect(roh).not.toContain('"kinder"');
  expect(roh).not.toContain('"eintraege"');

  await page.reload();
  await page.fill("#pw", "falschesPasswort");
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("#err")).not.toHaveText(/Entschlüssele/, { timeout: 30000 });
  await expect(page.locator("header.top")).toHaveCount(0);

  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  expect(await page.evaluate(() => S.kinder.length)).toBe(kinder);
});

test("Zweites LeDoK am selben Rechner löschen lässt das erste erhalten", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => lock());
  await page.click('[data-act="profilNeu"]');
  await page.fill("#profilName", "Frau Huber");
  await page.fill("#pw1", PW + "2");
  await page.fill("#pw2", PW + "2");
  await page.setChecked("#demo", false);
  await page.click('#setupForm button[type="submit"]');
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => lock());
  await expect(page.locator("#profilWahl option")).toHaveCount(2);

  await page.click("details.weitere summary");
  await expect(page.locator('details.weitere [data-act="wipeAll"]')).toHaveText("Dieses LeDoK löschen …");
  await page.click('details.weitere [data-act="wipeAll"]');
  await expect(page.locator("dialog[open]")).toContainText("Frau Huber");
  await page.fill("#msgTipp", "LÖSCHEN");
  await page.click("#msgJa");
  await expect(page.locator("#err")).toContainText("wurde gelöscht", { timeout: 30000 });

  // Das erste LeDoK ist weiter da und öffnet mit seinem Passwort
  await expect(page.locator("#profilWahl")).toHaveCount(0);
  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  expect(await page.evaluate(() => S.kinder.length)).toBeGreaterThan(0);
});

test("Fachlehrkraft startet ohne Klasse", async ({ page }) => {
  await neueKlasse(page, { rolle: "fl" });
  expect(await page.evaluate(() => [S.meta.rolle, S.kinder.length])).toEqual(["fl", 0]);
  // Einstellungen: nur Fachpakete, Ansicht und Daten & Sicherheit; leere Gruppen fehlen
  await page.click('[data-act="tab"][data-v="einst"]');
  await expect(page.locator("nav.snav .sgl")).toHaveText(["Klasse & Team", "Programm"]);
  await expect(page.locator("nav.snav button")).toHaveText([/Fachpakete/, /Ansicht/, /Daten & Sicherheit/]);
});

test("Versionsdialog und Problembericht ohne Schülernamen", async ({ page }) => {
  await neueKlasse(page);
  const name = await page.evaluate(() => S.kinder[0].vorname);
  await page.click("#verTag");
  await expect(page.locator("#dlg")).toContainText("Version");
  await page.click("#uePm");
  await page.fill("#pmText", "Test");
  await expect(page.locator("#pmVorschau")).toContainText("Rolle: Klassenlehrkraft");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#pmDatei")]);
  expect(dl.suggestedFilename()).toMatch(/^LeDoK-Problembericht-.*\.txt$/);
  const text = await page.textContent("#pmVorschau");
  if (name) expect(text).not.toContain(name);
});

test("Rückmeldung einer Fachlehrkraft am selben Rechner kommt mit Bestätigung an", async ({ page }) => {
  // Klassenlehrkraft legt eine Fachlehrkraft an; das Fachpaket wird hier direkt übergeben statt per Datei
  await neueKlasse(page);
  const paket = await page.evaluate(() => {
    const fach = S.raster[0].fach;
    const a = { name: "Frau Huber", faecher: [fach], asv: false, alle: true, kinder: [], namen: true, verlauf: false, id: neueId(), rkey: b64(rnd(32)), version: 0 };
    S.meta.fachlehrer.push(a);
    const d = fachpaketDaten(a, flKinder(a));
    a.version = d.version; save();
    return d;
  });
  await page.evaluate(() => lock());

  // Fachlehrkraft im eigenen LeDoK auf demselben Rechner
  await page.click('[data-act="profilNeu"]');
  await page.fill("#profilName", "Frau Huber");
  await page.check('input[name=rolle][value="fl"]');
  await page.fill("#pw1", PW + "2");
  await page.fill("#pw2", PW + "2");
  await page.click('#setupForm button[type="submit"]');
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await page.evaluate((d) => fachpaketUebernehmen(d), paket);
  await page.click('dialog[open] [data-act="closeDlg"]');
  await page.evaluate(async () => {
    const k = S.kinder[0], c = S.raster.find((r) => nimmtTeil(k, r.fach) && !kinderVon(r.id).length);
    addEntry(k.id, c.id, 7, "b"); await saveNow();
  });
  const post = await page.evaluate((pid) => localStorage.getItem("ledok.post." + pid), paket.pid);
  expect(post).toBeTruthy();
  expect(post).not.toContain('"eintraege"');
  await page.evaluate(() => lock());

  // Klassenlehrkraft öffnet ihr LeDoK: die Rückmeldung wird angeboten und erst nach „Übernehmen“ eingetragen
  await page.selectOption("#profilWahl", { index: 0 });
  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  const dlg = page.locator("dialog[open]");
  await expect(dlg).toContainText("auf diesem Rechner", { timeout: 15000 });
  const vorher = await page.evaluate(() => S.eintraege.length);
  await page.click("#rueckOk");
  const neu = await page.evaluate(() => S.eintraege.filter((e) => e.von === "Frau Huber"));
  expect(neu.length).toBe(1);
  expect(neu[0].w).toBe(7);
  expect(await page.evaluate(() => S.eintraege.length)).toBe(vorher + 1);
  expect(await page.evaluate((e) => flMark(e.k, e.c), neu[0])).toContain(">Hu<");
  expect(await page.evaluate((pid) => localStorage.getItem("ledok.post." + pid + ".ok"), paket.pid)).toBeTruthy();
  await page.evaluate(() => lock());

  // Beim nächsten Öffnen fragt LeDoK nicht noch einmal
  await page.selectOption("#profilWahl", { index: 0 });
  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.evaluate(() => lock());

  // Die Fachlehrkraft sieht ihre Bewertungen danach als zurückgemeldet
  await page.selectOption("#profilWahl", { index: 1 });
  await page.fill("#pw", PW + "2");
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => saveNow());
  expect(await page.evaluate(() => paketNeu(S.meta.pakete[0]))).toBe(0);
});

test("Desktop: gefundenes Update wird erst nach Zustimmung eingespielt", async ({ page }) => {
  // Nachgebaute Schnittstelle der Desktop-App: Im Update-Ordner liegt eine neuere, gültige Datei.
  await page.addInitScript(() => {
    const daten = {};
    window.__upd = { installiert: 0 };
    window.ledokDesktop = {
      info: async () => ({ shell: "1.0.0", os: "win32", version: "1.0.0", mitgeliefert: "1.0.0", aktualisiert: false, updateKey: "CE5F-1656-01AF", updateSuchordner: "S:\\LeDoK" }),
      datenLaden: (k) => daten[k] || null,
      datenSpeichern: async (k, t) => { daten[k] = t; return { ok: true }; },
      datenLoeschen: async (k) => { delete daten[k]; return { ok: true }; },
      sicherung: async () => ({ ok: true, datei: "x.lernstand" }),
      sicherungenOeffnen: async () => "",
      updateSuchen: async () => ({ ok: true, gefunden: true, version: "9.9.9", datum: "2026-10-19T10:00:00Z", hinweise: "Neu: Testfunktion", fp: "CE5F-1656-01AF", datei: "LeDoK-9.9.9.ledok-update", ort: "S:\\LeDoK" }),
      updateOnlineSuchen: async () => { throw new Error("darf ohne Freigabe der Schule nicht aufgerufen werden"); },
      updateGefundenInstallieren: async () => { window.__upd.installiert++; return { ok: true, version: "9.9.9" }; },
    };
  });
  await neueKlasse(page, { demo: false });
  await expect(page.locator("#verTag")).toContainText("Update 9.9.9 verfügbar");
  const dlg = page.locator("#dlg");
  await expect(dlg).toContainText("Update 9.9.9 verfügbar – jetzt einspielen?", { timeout: 10000 });
  await expect(dlg).toContainText("Neu: Testfunktion");
  await page.click("#u2n");
  expect(await page.evaluate(() => window.__upd.installiert)).toBe(0);
  await page.click("#verTag");
  await page.click("#updJetzt");
  await page.click("#u2j");
  await expect.poll(() => page.evaluate(() => window.__upd.installiert)).toBe(1);
});

// ---------- Dokumente: Briefkopf, LEG-Abschnitte und Druck ----------
// Kleinstes gültiges PNG (1 × 1 Pixel)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function zuDokumente(page) {
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="dokumente"]');
  await expect(page.locator("#dokPrev")).toBeVisible();
}

test("Dokumente: Briefkopf und Fußzeile erscheinen auf LEG-Bogen und Bericht", async ({ page }) => {
  await neueKlasse(page);
  await zuDokumente(page);
  const [wahl] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-act="kopfLogo"]')]);
  await wahl.setFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator(".dok-logo")).toBeVisible();
  await page.fill("#kopfAnschrift", "Schulstraße 1\n12345 Musterstadt");
  await page.fill('[data-bind="meta.kopf.fuss"]', "Vertraulich");
  const vorschau = page.locator("#dokPrev");
  await expect(vorschau.locator("img.bk-logo")).toBeVisible();
  await expect(vorschau.locator(".bk-txt")).toContainText("12345 Musterstadt");
  await expect(vorschau.locator(".pfuss")).toHaveText("Vertraulich");

  await page.click('[data-act="dokArt"][data-v="bericht"]');
  await expect(vorschau.locator("img.bk-logo")).toBeVisible();
  await expect(vorschau).toContainText("Bericht – Entwurf");

  // Listen bekommen den Briefkopf erst, wenn er dafür eingeschaltet ist
  expect(await page.evaluate(() => notenSeite())).not.toContain('class="bk"');
  await page.check('[data-bind="meta.kopf.liste"]');
  expect(await page.evaluate(() => notenSeite())).toContain('class="bk"');

  // Alles bleibt nach dem Speichern erhalten
  await page.evaluate(() => saveNow());
  await page.reload();
  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  const kopf = await page.evaluate(() => S.meta.kopf);
  expect(kopf.logo).toMatch(/^data:image\/png;base64,/);
  expect(kopf.anschrift).toBe("Schulstraße 1\n12345 Musterstadt");
  expect(kopf.fuss).toBe("Vertraulich");
  expect(kopf.liste).toBe(true);
});

test("Dokumente: LEG-Abschnitte ausschalten, verschieben und Freitext mit Platzhaltern", async ({ page }) => {
  await neueKlasse(page);
  await zuDokumente(page);
  const vorschau = page.locator("#dokPrev");
  await expect(vorschau).toContainText("So weit bist du in den Fächern");
  await page.uncheck('[aria-label="Fächertabelle zeigen"]');
  await expect(vorschau).not.toContainText("So weit bist du in den Fächern");

  await page.click('[data-act="legFrei"]');
  const frei = page.locator(".dabs").last();
  await frei.locator('input[type="text"]').fill("Termin");
  await frei.locator("textarea").fill("Liebe Eltern von {Vorname}, wir sprechen über {Stärken}. {Unbekannt}");
  const kuerzel = await page.evaluate(() => sortedKids("alle")[0].id);
  await expect(vorschau).toContainText(`Liebe Eltern von ${kuerzel}, wir sprechen über`);
  await expect(vorschau).toContainText("{Unbekannt}");
  await expect(vorschau.locator("h4", { hasText: "Termin" })).toBeVisible();

  // Zweimal nach oben: steht dann vor den Unterschriften
  const freiZeile = page.locator(".dabs", { has: page.locator('[aria-label="Text des Abschnitts"]') });
  for (let i = 0; i < 2; i++) await freiZeile.locator('[data-v="hoch"]').click();
  const typen = await page.evaluate(() => S.meta.leg.bloecke.map((b) => b.typ));
  expect(typen.slice(-3)).toEqual(["frei", "unterschrift", "verlauf"]);
  const text = await vorschau.textContent();
  expect(text.indexOf("Liebe Eltern")).toBeLessThan(text.indexOf("Erziehungsberechtigte"));

  // Im LEG-Editor des Kindes ist die ausgeschaltete Fächertabelle verschwunden
  await page.click('nav.tabs [data-v="kind"]');
  await page.click('[data-act="expTab"][data-v="leg"]');
  await expect(page.locator("[data-lefach]")).toHaveCount(0);
  await expect(page.locator(".preview")).toContainText("Liebe Eltern von");

  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="dokumente"]');
  await page.click('[data-act="legTitelReset"]');
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.meta.leg.bloecke.map((b) => b.typ))).toEqual(await page.evaluate(() => LEG_STANDARD));
});

test("Dokumente: ältere LEG-Einstellungen werden übernommen", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const L = await page.evaluate(() =>
    legMigration({ titel: { stark: "Super!", ziele: "" }, zeigen: { faecher: false, verlauf: true }, selbst: ["Ich lese gern."] })
  );
  const b = Object.fromEntries(L.bloecke.map((x) => [x.typ, x]));
  expect(L.bloecke.map((x) => x.typ)).toEqual(["pers", "stark", "ueben", "faecher", "selbst", "ziele", "vereinb", "unterschrift", "verlauf"]);
  expect(b.stark.titel).toBe("Super!");
  expect(b.ziele.titel).toBe("");
  expect(b.ueben.titel).toBe("Daran arbeitest du noch");
  expect(b.faecher.an).toBe(false);
  expect(b.verlauf.an).toBe(true);
  expect(L.selbst).toEqual(["Ich lese gern."]);
  expect(L.titel).toBeUndefined();
  // Ungültige Abschnitte und Werte werden aussortiert
  const M = await page.evaluate(() => legMigration({ bloecke: [{ typ: "xss" }, { typ: "frei", text: 5, linien: 99 }, { typ: "stark" }, { typ: "stark" }] }));
  expect(M.bloecke.filter((x) => x.typ === "stark")).toHaveLength(1);
  expect(M.bloecke.find((x) => x.typ === "frei")).toMatchObject({ text: "", linien: 6 });
  expect(M.bloecke.some((x) => x.typ === "xss")).toBe(false);
});

test("Druck: alle Dokumente der Beispielklasse sind vollständig und ergeben ein PDF", async ({ page }) => {
  await neueKlasse(page);
  const { html, kinder } = await page.evaluate(() => {
    S.meta.schule = "Grundschule Musterstadt";
    Object.assign(S.meta.kopf, { anschrift: "Schulstraße 1", fuss: "Vertraulich", leg: true, bericht: true, liste: true });
    S.meta.leg.bloecke.push({ typ: "frei", an: true, titel: "Termin", text: "{Vorname} ({Jgst}) · {Schuljahr} · {Ziele}", linien: 2, id: neueId() });
    S.meta.leg.bloecke.find((b) => b.typ === "verlauf").an = true;
    UI.fgFach = S.raster[0].fach; UI.fgEb = 2;
    const ks = sortedKids("alle");
    return {
      kinder: ks.length,
      html: ks.map(legSeite).join("") + ks.map(berichtSeite).join("") + notenSeite() + asvBemerkungSeite("alle") + foerderSeite(),
    };
  });
  expect(kinder).toBeGreaterThan(0);
  expect(html).not.toMatch(/undefined|NaN|\[object /);
  expect(html).not.toMatch(/\{(Vorname|Name|Jgst|Schuljahr|Ziele|Fach|Liste|Kompetenz)\}/);
  // LEG mit Lernverlauf: zwei Seiten je Kind, dazu ein Bericht je Kind und drei Listen
  expect((html.match(/<section class="page/g) || []).length).toBe(kinder * 3 + 3);
  expect((html.match(/class="pfuss"/g) || []).length).toBe(kinder * 3 + 3);

  await page.evaluate((h) => { document.querySelector("#print-root").innerHTML = h; }, html);
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ format: "A4" });
  const seiten = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  expect(seiten).toBeGreaterThanOrEqual(kinder * 3 + 3);
});

test("Dokumente: weitere LEG-Vorlage gilt für gewählte Jahrgangsstufen", async ({ page }) => {
  await neueKlasse(page);
  await zuDokumente(page);
  await page.click('[data-act="legVNeu"]');
  await page.fill("#atx", "LEG Jgst. 1");
  await page.click('#atf button[type="submit"]');
  await expect(page.locator('[aria-label="Vorlage bearbeiten"]')).toHaveValue(/.+/);
  await page.check('[data-chg="legVJgst"][data-v="1"]');
  await page.fill('[aria-label="Überschrift Stärken"]', "Das klappt super");
  await page.locator('[aria-label="Überschrift Stärken"]').blur();
  const r = await page.evaluate(() => {
    const k1 = S.kinder.find((k) => +k.jgst === 1), k2 = S.kinder.find((k) => +k.jgst !== 1);
    return { v: S.meta.legVorlagen.map((v) => ({ name: v.name, jgst: v.jgst })), l1: k1 && legSeite(k1), l2: k2 && legSeite(k2), std: legTitel("stark") };
  });
  expect(r.v).toEqual([{ name: "LEG Jgst. 1", jgst: [1] }]);
  expect(r.std).toBe("Das kannst du schon gut");
  if (r.l1) expect(r.l1).toContain("Das klappt super");
  if (r.l2) expect(r.l2).toContain("Das kannst du schon gut");

  // Eine zweite Vorlage, die Jgst. 1 übernimmt, nimmt sie der ersten weg
  await page.click('[data-act="legVNeu"]');
  await page.fill("#atx", "Zweite");
  await page.click('#atf button[type="submit"]');
  await page.check('[data-chg="legVJgst"][data-v="1"]');
  expect(await page.evaluate(() => S.meta.legVorlagen.map((v) => v.jgst))).toEqual([[], [1]]);

  await page.click('[data-act="legVWeg"]');
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.meta.legVorlagen.map((v) => v.name))).toEqual(["LEG Jgst. 1"]);
  await expect(page.locator('[aria-label="Vorlage bearbeiten"]')).toHaveValue("std");
});

test("Dokumente: Vorlage als Datei exportieren und in einem anderen LeDoK einlesen", async ({ page }) => {
  await neueKlasse(page);
  const namen = await page.evaluate(() => {
    S.meta.kopf.anschrift = "Schulstraße 1";
    S.meta.leg.bloecke.push({ typ: "frei", an: true, titel: "Termin", text: "Am {Datum}", linien: 1, id: neueId() });
    save();
    return S.kinder.map((k) => k.vorname).filter(Boolean);
  });
  await zuDokumente(page);
  await page.click('[data-act="vorlageExport"]');
  await expect(page.locator("#vexKopf")).toBeChecked();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('#vexf button[type="submit"]')]);
  expect(dl.suggestedFilename()).toBe("LeDoK-Vorlage-Standard.ledok-vorlage");
  const text = require("fs").readFileSync(await dl.path(), "utf8");
  const d = JSON.parse(text);
  expect(d.app).toBe("ledok-vorlage");
  expect(d.kopf.anschrift).toBe("Schulstraße 1");
  for (const n of namen) expect(text).not.toContain(n);
  expect(text).not.toContain('"kinder"');

  // Zweites LeDoK ohne Beispielklasse liest die Datei ein
  await page.evaluate(() => lock());
  await page.click('[data-act="profilNeu"]');
  await page.fill("#profilName", "Frau Huber");
  await page.fill("#pw1", PW + "2");
  await page.fill("#pw2", PW + "2");
  await page.setChecked("#demo", false);
  await page.click('#setupForm button[type="submit"]');
  await page.click('#setupForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await zuDokumente(page);
  const [wahl] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-act="vorlageImport"]')]);
  await wahl.setFiles({ name: "v.ledok-vorlage", mimeType: "application/json", buffer: Buffer.from(text) });
  await expect(page.locator("#dlgMsg")).toContainText("Briefkopf");
  await page.click("#msgJa");
  const neu = await page.evaluate(() => ({ v: S.meta.legVorlagen, kopf: S.meta.kopf.anschrift }));
  expect(neu.kopf).toBe("Schulstraße 1");
  expect(neu.v).toHaveLength(1);
  expect(neu.v[0].name).toBe("Standard (2)");
  expect(neu.v[0].bloecke.some((b) => b.typ === "frei" && b.titel === "Termin")).toBe(true);

  // Fremde oder kaputte Dateien werden abgelehnt
  const [w2] = await Promise.all([page.waitForEvent("filechooser"), page.click('[data-act="vorlageImport"]')]);
  await w2.setFiles({ name: "x.ledok-vorlage", mimeType: "application/json", buffer: Buffer.from('{"app":"ledok-fachpaket"}') });
  await expect(page.locator("dialog[open]")).toContainText("kann nicht gelesen werden");
  expect(await page.evaluate(() => S.meta.legVorlagen.length)).toBe(1);
});

test("Dokumente: LEG-Vorlagen aus Dateien werden bereinigt", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const v = await page.evaluate(() => legVorlageBereinigen({ id: "<b>", name: "  ", jgst: [0, 2, 2, "3", 9], bloecke: [{ typ: "frei", titel: 5 }] }));
  expect(v.id).toMatch(/^[0-9a-f]{16}$/);
  expect(v.name).toBe("Vorlage");
  expect(v.jgst).toEqual([2, 3]);
  expect(v.bloecke[0]).toMatchObject({ typ: "frei", titel: "" });
  const r = await page.evaluate(() => {
    try { vorlageEinlesen({ app: "ledok-vorlage", name: "X", leg: { bloecke: [] }, kopf: { logo: "javascript:alert(1)", anschrift: "A" } }); }
    catch (e) { return "fehler"; }
    return vorlageEinlesen({ app: "ledok-vorlage", name: "X", leg: { bloecke: [] }, kopf: { logo: "javascript:alert(1)", anschrift: "A" } }).kopf;
  });
  expect(r).toMatchObject({ logo: "", anschrift: "A" });
});

test("Schnellsuche: Strg+K findet Kinder, Themen und Einstellungen", async ({ page }) => {
  await neueKlasse(page);
  const kind = await page.evaluate(() => sortedKids("alle")[2].id);
  await page.keyboard.press("Control+k");
  await expect(page.locator("#suIn")).toBeFocused();
  await page.keyboard.type(kind);
  await expect(page.locator(".suitem").first()).toContainText(kind);
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog#dlg[open]")).toHaveCount(0);
  expect(await page.evaluate(() => [UI.tab, UI.kind])).toEqual(["kind", kind]);

  await page.click('[data-act="suche"]');
  await page.keyboard.type("dokumente");
  await page.keyboard.press("Enter");
  await expect(page.locator("#dokPrev")).toBeVisible();

  const thema = await page.evaluate(() => S.raster.find((r) => !r.aus && bewertbar(r) && hatModus(r, "beob")));
  await page.keyboard.press("Control+k");
  await page.keyboard.type(thema.text.split(" ").slice(0, 3).join(" "));
  await page.locator(".suitem", { hasText: "Thema" }).first().click();
  expect(await page.evaluate(() => UI.tab)).toBe("erfassen");

  await page.keyboard.press("Control+k");
  await page.keyboard.type("xyzgibtsnicht");
  await expect(page.locator("#suList")).toContainText("Nichts gefunden");
});

test("Druckvorschau erscheint vor dem Drucken", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { window.print = () => { window.__gedruckt = (window.__gedruckt || 0) + 1; }; });
  await page.click('nav.tabs [data-v="export"]');
  await page.click('[data-act="printNoten"]');
  await expect(page.locator("#dlg .druckprev")).toContainText("Notenvorschläge");
  await page.click('#dlg [data-act="closeDlg"]');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__gedruckt || 0)).toBe(0);

  await page.click('[data-act="printAll"][data-v="bericht"]');
  const n = await page.evaluate(() => sortedKids(UI.expJgst).length);
  await expect(page.locator("#dlg")).toContainText(`${n} Dokumente`);
  await page.click("#dvDruck");
  await expect.poll(() => page.evaluate(() => window.__gedruckt || 0)).toBe(1);
  expect(await page.evaluate(() => document.querySelectorAll("#print-root .page").length)).toBe(n);
});

test("Förderplan: anlegen, aus dem LEG-Bogen füllen, drucken und mit dem Kind löschen", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { window.print = () => { window.__druck = document.querySelector("#print-root").innerHTML; }; });
  await page.click('nav.tabs [data-v="kind"]');
  await page.click('[data-act="expTab"][data-v="foerder"]');
  await page.click('[data-act="fpNeu"]');
  const kid = await page.evaluate(() => UI.kind);
  await page.fill('[data-fp="zeitraum"]', "2. Halbjahr");
  await page.fill('[data-fp="text"][data-i="0"]', "Liest kurze Texte flüssig vor.");
  await page.fill('[data-fp="massnahmen"][data-i="0"]', "Lesepatenschaft");
  await page.selectOption('[data-fp="stand"][data-i="0"]', "teilweise");
  const f = await page.evaluate((k) => S.foerderplaene[k], kid);
  expect(f.zeitraum).toBe("2. Halbjahr");
  expect(f.ziele[0]).toMatchObject({ text: "Liest kurze Texte flüssig vor.", massnahmen: "Lesepatenschaft", stand: "teilweise" });
  await expect(page.locator(".preview")).toContainText("Lesepatenschaft");

  // LEG-Ziele kommen dazu, ohne vorhandene zu doppeln
  await page.evaluate((k) => { const kd = kidById(k); const t = S.texte[textKey(kd)] = S.texte[textKey(kd)] || {}; t.leg = { ...(t.leg || {}), ziele: ["Schreibt Wörter lautgetreu.", "Liest kurze Texte flüssig vor."] }; }, kid);
  const vorher = await page.evaluate((k) => legInhalt(kidById(k)).ziele, kid);
  await page.click('[data-act="fpAusLeg"]');
  const ziele = await page.evaluate((k) => S.foerderplaene[k].ziele.map((z) => z.text), kid);
  expect(vorher).toHaveLength(2);
  for (const z of vorher) expect(ziele.filter((t) => t === z)).toHaveLength(1);

  await page.click('[data-act="printOne"][data-v="foerder"]');
  await page.click("#dvDruck");
  await expect.poll(() => page.evaluate(() => window.__druck || "")).toContain("Förderplan");
  expect(await page.evaluate(() => window.__druck)).toContain("Lesepatenschaft");

  // Sammeldruck unter Export enthält nur Kinder mit Plan
  await page.evaluate(() => { window.__druck = ""; ACT.printFoerderAlle(); });
  await expect(page.locator(".druckprev section.page")).toHaveCount(1);
  await page.click('#dlg [data-act="closeDlg"]');

  await page.evaluate((k) => kindLoeschen(k), kid);
  expect(await page.evaluate((k) => k in S.foerderplaene, kid)).toBe(false);
});

test("Förderplan: Daten aus Dateien werden bereinigt", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const r = await page.evaluate(() => fpBereinigen({
    "<x>": { ziele: [] },
    a1: { zeitraum: 5, anlass: "A", ziele: [{ id: "<b>", text: "Z", stand: "kaputt", bis: "morgen" }, "quatsch"] },
  }));
  expect(Object.keys(r)).toEqual(["a1"]);
  expect(r.a1.zeitraum).toBe("");
  expect(r.a1.ziele).toHaveLength(1);
  expect(r.a1.ziele[0]).toMatchObject({ text: "Z", stand: "offen", bis: "" });
  expect(r.a1.ziele[0].id).toMatch(/^[0-9a-f]{16}$/);
});

test("LEG-Planer: Termine vergeben, Einladungen und Terminliste drucken", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="export"]');
  const kinder = await page.evaluate(() => sortedKids(UI.expJgst).map((k) => k.id));
  await page.click('[data-act="terminFolge"]');
  await page.fill("#tfD", "2026-11-10");
  await page.fill("#tfZ", "14:00");
  await page.fill("#tfM", "20");
  await page.fill("#tfP", "5");
  await page.click('#tff button[type="submit"]');
  const t = await page.evaluate(() => sortedKids(UI.expJgst).map((k) => terminVon(k)));
  expect(t[0]).toEqual({ d: "2026-11-10", z: "14:00", ok: false });
  expect(t[1].z).toBe("14:25");
  expect(t.every(Boolean)).toBe(true);

  // Einzelnen Termin ändern und als geführt markieren
  await page.fill(`[aria-label="Uhrzeit ${kinder[0]}"]`, "08:15");
  await page.locator(`[aria-label="Uhrzeit ${kinder[0]}"]`).blur();
  await page.check(`[aria-label="Gespräch mit ${kinder[0]} geführt"]`);
  expect(await page.evaluate((id) => terminVon(kidById(id)), kinder[0])).toEqual({ d: "2026-11-10", z: "08:15", ok: true });
  await expect(page.locator(".card", { hasText: "LEG-Planer" })).toContainText("1 geführt");

  const r = await page.evaluate((id) => {
    const k = kidById(id);
    return { einl: einladungSeite(k), leg: legSeite(k), liste: terminSeite(sortedKids("alle")) };
  }, kinder[0]);
  expect(r.einl).toContain("Dienstag, 10.11.2026, um 08:15 Uhr");
  expect(r.einl).toContain("bitte abtrennen");
  expect(r.einl).not.toMatch(/\{[A-Za-zÄÖÜäöü]+\}|undefined/);
  expect(r.leg).toContain("Gespräch am 10.11.2026");
  expect(r.liste).toContain("08:15");
  expect(r.liste.indexOf("08:15")).toBeLessThan(r.liste.indexOf("14:25"));

  // Ein LEG-Entwurf zurücksetzen lässt den Termin stehen
  await page.evaluate((id) => { const k = kidById(id); S.texte[textKey(k)].leg = { stark: [], ueben: [], ziele: [], faecher: {} }; UI.kind = id; }, kinder[0]);
  await page.evaluate(() => { ACT.legReset(); });
  await page.click("#msgJa");
  expect(await page.evaluate((id) => terminVon(kidById(id)), kinder[0])).toBeTruthy();

  // Datum leeren entfernt den Termin
  await page.fill(`[aria-label="Datum ${kinder[1]}"]`, "");
  await page.locator(`[aria-label="Datum ${kinder[1]}"]`).blur();
  expect(await page.evaluate((id) => terminVon(kidById(id)), kinder[1])).toBeNull();
});

test("Dokumente: Einladungstext anpassen mit Vorschau", async ({ page }) => {
  await neueKlasse(page);
  await zuDokumente(page);
  await page.click('[data-act="dokArt"][data-v="einladung"]');
  const vorschau = page.locator("#dokPrev");
  await expect(vorschau).toContainText("Einladung zum Lernentwicklungsgespräch");
  await expect(vorschau).toContainText("am ______________ um ________ Uhr");
  await page.fill('[data-bind="meta.einladung.text"]', "Hallo {Vorname}, Termin {Termin}.");
  const kuerzel = await page.evaluate(() => sortedKids("alle")[0].id);
  await expect(vorschau).toContainText(`Hallo ${kuerzel}, Termin am`);
  await page.uncheck('[data-bind="meta.einladung.rueck"]');
  await expect(vorschau).not.toContainText("bitte abtrennen");
  await page.click('[data-act="einladungReset"]');
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.meta.einladung.rueck)).toBe(true);
});

test("Desktop mit älterem Installer: Versionsdialog ohne automatische Suche", async ({ page }) => {
  // Programm-Hülle vor der automatischen Update-Suche: nur Update per Datei
  await page.addInitScript(() => {
    window.ledokDesktop = {
      info: async () => ({ shell: "1.0.0", os: "win32", version: "1.0.0", mitgeliefert: "1.0.0", aktualisiert: false, updateKey: "CE5F-1656-01AF" }),
      datenLaden: () => null, datenSpeichern: async () => ({ ok: true }), datenLoeschen: async () => ({ ok: true }),
      sicherung: async () => ({ ok: true }), sicherungenOeffnen: async () => "",
      updatePruefen: async () => ({ ok: false, fehler: "–" }), updateInstallieren: async () => ({ ok: false }), updateZuruecksetzen: async () => ({ ok: true }),
    };
  });
  await page.goto(URL);
  await page.click("#verTag");
  await expect(page.locator("#dlg")).toContainText("kommt mit dem nächsten Installer");
  await expect(page.locator("#updWahl")).toBeEnabled();
  await expect(page.locator("#updSuchen")).toHaveCount(0);
});

test("Desktop: nach einem Update zur vorherigen Version zurück", async ({ page }) => {
  await page.addInitScript(() => {
    window.__zurueck = 0;
    window.ledokDesktop = {
      info: async () => ({ shell: "1.1.0", os: "darwin", version: "1.1.3", mitgeliefert: "1.1.0", aktualisiert: true, updateDatum: "2026-10-20T10:00:00Z", updateKey: "CE5F-1656-01AF", vorherigeVersion: "1.1.2", ausgelassen: null }),
      datenLaden: () => null, datenSpeichern: async () => ({ ok: true }), datenLoeschen: async () => ({ ok: true }),
      sicherung: async () => ({ ok: true }), sicherungenOeffnen: async () => "",
      updatePruefen: async () => ({ ok: false, fehler: "–" }), updateInstallieren: async () => ({ ok: false }), updateZuruecksetzen: async () => ({ ok: true }),
      updateSuchen: async () => ({ ok: true, gefunden: false }),
      updateVorherige: async () => { window.__zurueck++; return { ok: true }; },
    };
  });
  await page.goto(URL);
  await page.click("#verTag");
  await expect(page.locator("#updReset")).toContainText("ausgelieferten Version 1.1.0");
  await page.click("#updVorher");
  await expect(page.locator(".msgtext")).toContainText("Zur vorherigen Version 1.1.2 zurückkehren?");
  await page.click("#msgNein");
  expect(await page.evaluate(() => window.__zurueck)).toBe(0);
  await page.click("#updVorher");
  await page.click("#msgJa");
  await expect.poll(() => page.evaluate(() => window.__zurueck)).toBe(1);
});

test("Desktop: ohne vorheriges Update-Paket nur zurück zur ausgelieferten Version", async ({ page }) => {
  await page.addInitScript(() => {
    window.ledokDesktop = {
      info: async () => ({ shell: "1.1.0", os: "win32", version: "1.1.3", mitgeliefert: "1.1.0", aktualisiert: true, updateDatum: "2026-10-20T10:00:00Z", updateKey: "CE5F-1656-01AF", vorherigeVersion: "1.1.0", ausgelassen: "1.1.4" }),
      datenLaden: () => null, datenSpeichern: async () => ({ ok: true }), datenLoeschen: async () => ({ ok: true }),
      sicherung: async () => ({ ok: true }), sicherungenOeffnen: async () => "",
      updatePruefen: async () => ({ ok: false, fehler: "–" }), updateInstallieren: async () => ({ ok: false }), updateZuruecksetzen: async () => ({ ok: true }),
      updateSuchen: async () => ({ ok: true, gefunden: false }), updateVorherige: async () => ({ ok: true }),
    };
  });
  await page.goto(URL);
  await page.click("#verTag");
  await expect(page.locator("#updReset")).toBeVisible();
  await expect(page.locator("#updVorher")).toHaveCount(0);
  await expect(page.locator("#dlg")).toContainText("Versionen bis 1.1.4 werden nicht mehr automatisch angeboten");
});

test("Dokumente: Druckbild mit Schriftgröße, Schriftart und Graustufen", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { window.print = () => { window.__druck = { k: document.querySelector("#print-root").className, z: document.querySelector("#print-root").style.zoom }; }; });
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="dokumente"]');
  await page.selectOption('[data-bind="meta.druck.groesse"]', "125");
  await page.selectOption('[data-bind="meta.druck.schrift"]', "sans");
  await page.check('[data-bind="meta.druck.grau"]');
  expect(await page.evaluate(() => S.meta.druck)).toEqual({ groesse: 125, schrift: "sans", grau: true });
  await expect(page.locator("#dokPrev")).toHaveClass(/d-sans/);
  // Die Vorschau wird nach dem Umschalten neu aufgebaut; ein abgelöstes Element liefert eine leere Schriftart
  await expect.poll(() => page.locator("#dokPrev .page p").first().evaluate((e) => e.isConnected ? getComputedStyle(e).fontFamily : "")).toContain("Arial");
  await page.evaluate(() => ACT.printNoten());
  await expect(page.locator(".druckprev")).toHaveClass(/d-sans/);
  await page.click("#dvDruck");
  await expect.poll(() => page.evaluate(() => window.__druck)).toEqual({ k: "d-sans d-grau", z: "1.25" });
  expect(await page.evaluate(() => druckBereinigen({ groesse: 300, schrift: "<x>", grau: "ja" }))).toEqual({ groesse: 100, schrift: "serif", grau: true });
});

test("Datenprüfung: findet Reste ohne Kind oder Thema und räumt sie auf", async ({ page }) => {
  await neueKlasse(page);
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="daten"]');
  await page.click('[data-act="datenPruefen"]');
  await expect(page.locator("dialog[open]")).toContainText("Alles in Ordnung");
  await page.locator("dialog[open] button[type=submit]").click();

  const vorher = await page.evaluate(() => {
    const e = S.eintraege[0], k = S.kinder[0].id;
    S.eintraege.push({ ...e, k: "X99", t: 1 }, { ...e, c: "weg01", t: 2 });
    S.notizen.push({ k: "X99", ts: new Date().toISOString(), text: "alt" });
    S.texte["X99|2026/27|1"] = { bericht: "alt" };
    S.foerderplaene.X99 = fpBereinigen({ X99: { ziele: [] } }).X99;
    return { e: S.eintraege.length, n: S.notizen.length, k };
  });
  await page.click('[data-act="datenPruefen"]');
  const dlg = page.locator("dialog[open]");
  await expect(dlg).toContainText("1 Bewertungen zu Kindern");
  await expect(dlg).toContainText("1 Bewertungen zu Themen");
  await expect(dlg).toContainText("1 Förderpläne");
  await page.click("#msgJa");
  await expect(page.locator(".toast, #toast").first()).toContainText("Aufgeräumt");
  const nachher = await page.evaluate(() => ({ e: S.eintraege.length, n: S.notizen.length, t: Object.keys(S.texte).some((x) => x.startsWith("X99")), f: "X99" in S.foerderplaene }));
  expect(nachher).toEqual({ e: vorher.e - 2, n: vorher.n - 1, t: false, f: false });
});

test("Heute: Tagesfortschritt zeigt Fokustag und Fokuswoche und lässt sich ausblenden", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page);
  await page.click('nav.tabs button[data-v="heute"]');
  const balken = page.locator("#tagesbalken");
  await expect(balken).toContainText("Dein Tag");
  await expect(balken).toContainText(/Fokustag \d+ von \d+/);
  const [jetzt, max] = await Promise.all(["aria-valuenow", "aria-valuemax"].map((a) => balken.locator('[role="progressbar"]').getAttribute(a)));
  expect(+max).toBeGreaterThan(0);
  expect(+jetzt).toBeLessThanOrEqual(+max);
  await balken.locator('[data-act="tagesbalkenAus"]').click();
  await expect(balken).toHaveCount(0);
  // Bleibt nach erneutem Zeichnen aus und kommt über den Knopf oben zurück
  await page.click('nav.tabs button[data-v="erfassen"]');
  await page.click('nav.tabs button[data-v="heute"]');
  await expect(balken).toHaveCount(0);
  await page.click("#tagesbalkenAn");
  await expect(balken).toBeVisible();
});

async function askAntwort(page, text) {
  await page.fill("#atx", text);
  await page.click('#atf button[type="submit"]');
}

test("Sammelliste: Geld einsammeln, Zahlungsbriefe mit GiroCode und Kassenbuch @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="listeNeu"][data-v="geld"]');
  await askAntwort(page, "Kopiergeld");
  await askAntwort(page, "3,50");
  const l = await page.evaluate(() => listeVon(UI.liste));
  expect(l).toMatchObject({ titel: "Kopiergeld", betrag: 350, kasse: true });
  const [a, b, c] = await page.evaluate(() => sortedKids("alle").slice(0, 3).map((k) => k.id));
  await page.click(`[data-act="lZahl"][data-k="${a}"][data-w="bar"]`);
  await page.click(`[data-act="lZahl"][data-k="${b}"][data-w="ue"]`);
  await page.click(`[data-act="lZahl"][data-k="${c}"][data-w="frei"]`);
  await page.fill(`[data-chg="lBetrag"][data-k="${b}"]`, "4");
  await page.locator(`[data-chg="lBetrag"][data-k="${b}"]`).dispatchEvent("change");
  const stand = await page.evaluate(() => { const s = listeStand(listeVon(UI.liste)); return { ok: s.ok, n: s.n, ein: s.ein }; });
  expect(stand.ok).toBe(3);
  expect(stand.ein).toBe(750);
  await expect(page.locator(".lwrap")).toContainText("eingenommen 7,50 €");
  // Die Einnahmen stehen im Kassenbuch, der Saldo läuft mit
  const zeile = await page.evaluate(() => kassenbuch().find((x) => x.text === "Sammelliste: Kopiergeld"));
  expect(zeile.b).toBe(750);

  // Zahlungsbriefe nur für Kinder, die noch offen sind, jeweils mit GiroCode
  await page.click('[data-act="printZahlbrief"]');
  await expect(page.locator('#zbf input[name=zbArt][value="pers"]')).toBeChecked();
  await page.click('#zbf button[type="submit"]');
  const seiten = page.locator(".druckprev section.page");
  await expect(seiten).toHaveCount(stand.n - 3);
  await expect(page.locator(".druckprev svg.qr")).toHaveCount(stand.n - 3);
  const html = await page.locator(".druckprev").innerHTML();
  expect(html).not.toMatch(/undefined|NaN|\{(Vorname|Zweck|Betrag|Frist|Lehrkraft)\}/);
  expect(html).toContain("3,50 €");
  await page.click('#dlg [data-act="closeDlg"]');
  const epc = await page.evaluate(() => epcText(350, "Kopiergeld, 3a, Ben (S01)").split("\n"));
  expect(epc.slice(0, 4)).toEqual(["BCD", "002", "1", "SCT"]);
  expect(epc[6]).toBe("DE02120300000000202051");
  expect(epc[7]).toBe("EUR3.50");
  expect(epc[10]).toBe("Kopiergeld, 3a, Ben (S01)");

  // Verlässt ein Kind die Klasse, bleibt sein Geld in der Summe
  await page.evaluate((k) => kindLoeschen(k), a);
  const nachher = await page.evaluate(() => { const l = S.listen.find((x) => x.titel === "Kopiergeld"); return { ein: listeStand(l).ein, alt: l.alt }; });
  expect(nachher).toEqual({ ein: 750, alt: 350 });
});

test("Sammelliste: Kinder nach Name, Klasse und Jahrgangsstufe auswählen", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { const ks = sortedKids("alle"); ks[0].klasse = "1a"; ks[1].klasse = "1b"; ks[2].klasse = "1b"; save(); });
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="listeNeu"][data-v="geld"]');
  await askAntwort(page, "Lesenacht");
  await askAntwort(page, "5");
  const alle = await page.evaluate(() => S.kinder.length);
  await expect(page.locator(".lwer")).toContainText(`alle ${alle} Kinder`);
  await page.click('[data-act="listeKinder"]');
  // Klassenfilter: nur 1b anzeigen, alles abwählen, dann die angezeigten auswählen
  await page.selectOption("#lkKl", "1b");
  await expect(page.locator("#lkKids label:visible")).toHaveCount(2);
  await page.selectOption("#lkKl", "");
  await page.click("#lkAus");
  await page.selectOption("#lkKl", "1b");
  await page.click("#lkAn");
  await page.click('#lkf button[type="submit"]');
  let l = await page.evaluate(() => listeVon(UI.liste));
  const b = await page.evaluate(() => sortedKids("alle").filter((k) => k.klasse === "1b").map((k) => k.id));
  expect(l.kinder).toEqual(b);
  expect(await page.evaluate(() => listeStand(listeVon(UI.liste)).n)).toBe(2);
  await expect(page.locator(".ltab tr")).toHaveCount(3);
  // Jahrgangsstufe und Name ergänzen
  await page.click('[data-act="listeKinder"]');
  const jg = await page.evaluate(() => { const k = sortedKids("alle").find((k) => !k.klasse); return { jgst: String(k.jgst), n: sortedKids("alle").filter((x) => String(x.jgst) === String(k.jgst)).length }; });
  await page.selectOption("#lkJg", jg.jgst);
  await expect(page.locator("#lkKids label:visible")).toHaveCount(jg.n);
  await page.selectOption("#lkJg", "");
  await page.fill("#lkName", "s04");
  await expect(page.locator("#lkKids label:visible")).toHaveCount(1);
  await page.click("#lkAn");
  await page.click('#lkf button[type="submit"]');
  l = await page.evaluate(() => listeVon(UI.liste));
  expect(l.kinder).toEqual([...b, "S04"].sort());
  // Ein Kind mit Zahlung abwählen: Rückfrage, dann ist die Zahlung weg
  await page.click(`[data-act="lZahl"][data-k="${b[0]}"][data-w="bar"]`);
  await page.click('[data-act="listeKinder"]');
  await page.uncheck(`#lkKids input[value="${b[0]}"]`);
  await page.click('#lkf button[type="submit"]');
  await expect(page.locator("#msgJa")).toBeVisible();
  await page.click("#msgJa");
  l = await page.evaluate(() => listeVon(UI.liste));
  expect(l.st[b[0]]).toBeUndefined();
  expect(l.kinder).not.toContain(b[0]);
  // Alle wieder anhaken: die Liste gilt wieder für alle Kinder
  await page.click('[data-act="listeKinder"]');
  await page.click("#lkAn");
  await page.click('#lkf button[type="submit"]');
  expect(await page.evaluate(() => listeVon(UI.liste).kinder)).toBeNull();
});

test("Zahlungsbrief: allgemein oder personalisiert, mit oder ohne GiroCode", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('.lit:has-text("Ausflug Tierpark")');
  const offen = await page.evaluate(() => listeStand(listeVon(UI.liste)).offen.length);
  // allgemein mit GiroCode: eine Seite ohne Namen
  await page.click('[data-act="printZahlbrief"]');
  await page.check('#zbf input[name=zbArt][value="allg"]');
  await page.click('#zbf button[type="submit"]');
  await expect(page.locator(".druckprev section.page")).toHaveCount(1);
  await expect(page.locator(".druckprev svg.qr")).toHaveCount(1);
  const html = await page.locator(".druckprev").innerHTML();
  expect(html).toContain("Liebe Eltern,");
  expect(html).toContain("Nachnamen Ihres Kindes");
  expect(html).not.toMatch(/undefined|NaN|\{(Vorname|Name|Zweck|Betrag|Frist|Klasse)\}/);
  const namen = await page.evaluate(() => S.kinder.map((k) => k.vorname).filter(Boolean));
  for (const n of namen) expect(html).not.toContain(`von ${n}`);
  await page.click('#dlg [data-act="closeDlg"]');
  expect(await page.evaluate(() => listeVon(UI.liste).brief)).toEqual({ allg: true, code: true });
  // personalisiert ohne GiroCode: ein Brief je offenem Kind, Überweisungsdaten ohne QR-Code
  await page.click('[data-act="printZahlbrief"]');
  await expect(page.locator('#zbf input[name=zbArt][value="allg"]')).toBeChecked();
  await page.check('#zbf input[name=zbArt][value="pers"]');
  await page.check('#zbf input[name=zbCode][value="0"]');
  await page.click('#zbf button[type="submit"]');
  await expect(page.locator(".druckprev section.page")).toHaveCount(offen);
  await expect(page.locator(".druckprev svg.qr")).toHaveCount(0);
  await expect(page.locator(".druckprev .ztab").first()).toContainText("IBAN");
  await page.click('#dlg [data-act="closeDlg"]');
  // ohne gültige Bankverbindung ist „mit GiroCode“ gesperrt, der Brief bekommt den Abschnitt zum Zurückgeben
  await page.evaluate(() => { S.kasse.konto.iban = ""; });
  await page.click('[data-act="printZahlbrief"]');
  await expect(page.locator('#zbf input[name=zbCode][value="1"]')).toBeDisabled();
  await page.check('#zbf input[name=zbArt][value="allg"]');
  await page.click('#zbf button[type="submit"]');
  await expect(page.locator(".druckprev")).toContainText("Name des Kindes");
  await expect(page.locator(".druckprev svg.qr")).toHaveCount(0);
});

test("Sammelliste: Liste zum Abhaken und offene Listen auf „Heute“", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="listeNeu"][data-v="haken"]');
  await askAntwort(page, "Zeugnis unterschrieben");
  const k = await page.evaluate(() => sortedKids("alle")[0].id);
  await page.check(`[data-chg="lHaken"][data-k="${k}"]`);
  const l = await page.evaluate(() => listeVon(UI.liste));
  expect(l.betrag).toBe(0);
  expect(l.st[k]).toMatchObject({ w: "ok", b: 0 });
  expect(await page.evaluate(() => kassenbuch().some((x) => x.text.includes("Zeugnis")))).toBe(false);
  await page.click('nav.tabs [data-v="heute"]');
  await expect(page.locator(".hcard", { hasText: "Offene Listen" })).toContainText("Zeugnis unterschrieben");
  await page.click('[data-act="goListe"]:has-text("Zeugnis unterschrieben")');
  await expect(page.locator(".lwrap h3")).toHaveText("Zeugnis unterschrieben");
});

test("Klassenkasse: Bankverbindung prüfen, Beträge lesen und Buchungen mit Saldo", async ({ page }) => {
  await neueKlasse(page);
  const r = await page.evaluate(() => ({
    cent: ["8,50", "8.5", "1.234,50 €", "12", "0,05", "abc", "-3", "1,234"].map(centAus),
    iban: ["DE02 1203 0000 0000 2020 51", "de02120300000000202051", "DE02120300000000202052", "DE0212030000000020205", "AT611904300234573201"].map(ibanOk),
    euro: [euro(123450), euro(-1890), euro(5)],
  }));
  expect(r.cent).toEqual([850, 850, 123450, 1200, 5, null, null, null]);
  expect(r.iban).toEqual([true, true, false, false, true]);
  expect(r.euro).toEqual(["1.234,50 €", "−18,90 €", "0,05 €"]);

  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="kasse"]');
  const saldo = () => page.evaluate(() => { const z = kassenbuch(); return z.length ? z[z.length - 1].saldo : 0; });
  const vorher = await saldo();
  await page.fill("#bD", "2026-10-20");
  await page.fill("#bT", "Bastelmaterial");
  await page.fill("#bB", "12,40");
  await page.selectOption("#bA", "aus");
  await page.click('[data-act="buchungNeu"]');
  expect(await saldo()).toBe(vorher - 1240);
  await expect(page.locator("main")).toContainText("Bastelmaterial");
  // Eine ungültige IBAN wird angezeigt, der Zahlungsbrief kommt dann ohne GiroCode
  await page.evaluate(() => { S.kasse.konto.iban = "DE00123"; });
  expect(await page.evaluate(() => kontoOk())).toBe(false);
  const brief = await page.evaluate(() => zahlbriefSeite(S.listen.find((l) => l.betrag > 0), sortedKids("alle")[0]));
  expect(brief).not.toContain("<svg");
});

test("Fehltage: auf „Heute“ eintragen, Fokustag ohne fehlende Kinder, Übersicht und Datenprüfung", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page);
  await page.click('nav.tabs button[data-v="heute"]');
  const k = await page.evaluate(() => S.kinder.filter((k) => k.gruppe === "B" && !fehltagVon(k.id, today())).sort((a, b) => a.id.localeCompare(b.id))[0].id);
  const fokus = page.locator(".hcard", { hasText: "Fokustag Dienstag" }).locator(".badge");
  const vorher = await fokus.textContent();
  await page.click(`#anwesenheit [data-k="${k}"]`);
  await expect(page.locator(`#anwesenheit [data-k="${k}"]`)).toHaveClass(/fehlt/);
  expect(await page.evaluate((k) => fehltagVon(k, today()), k)).toMatchObject({ ganz: true, ent: true });
  const [, fertig, von] = /(\d+) von (\d+)/.exec(vorher);
  await expect(fokus).toHaveText(`${fertig} von ${+von - 1} fertig`);

  // Zweiter Klick: teilweise und unentschuldigt
  await page.click(`#anwesenheit [data-k="${k}"]`);
  await page.fill("#ftStd", "2");
  await page.uncheck("#ftEnt");
  await page.click('#ftf button[type="submit"]');
  const summe = await page.evaluate((k) => fehlSumme(k), k);
  expect(summe).toMatchObject({ n: 1, tage: 0, teil: 1, std: 2, stdU: 2 });

  // Übersicht unter Listen → Fehltage
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="fehltage"]');
  await expect(page.locator(".ftab")).toBeVisible();
  // „Doch anwesend“ entfernt den Eintrag wieder
  await page.evaluate((k) => fehltDialog(k, today()), k);
  await page.click("#ftWeg");
  expect(await page.evaluate((k) => fehltagVon(k, today()), k)).toBeNull();

  // Datenprüfung findet Fehltage ohne Kind
  await page.evaluate(() => { S.fehltage.push({ k: "X99", d: "2026-10-19", ganz: true, ent: true, std: 0, n: "", sj: S.meta.schuljahr, hj: 1 }); });
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="daten"]');
  await page.click('[data-act="datenPruefen"]');
  await expect(page.locator("dialog[open]")).toContainText("1 Fehltage zu Kindern");
  await page.click("#msgJa");
  await expect.poll(() => page.evaluate(() => S.fehltage.some((f) => f.k === "X99"))).toBe(false);
});

test("Stundenplan: Fächer erkennen, „Heute“ zeigt den Tag und führt zur Beobachtung", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page);
  const r = await page.evaluate(() => ["Mathe", "mathematik", "Deu", "Religion", "", "Ma"].map(spFach));
  expect(r.slice(0, 3)).toEqual(["Mathematik", "Mathematik", "Deutsch"]);
  expect(r[3]).toBeNull();
  expect(r[4]).toBeNull();
  await page.click('nav.tabs button[data-v="heute"]');
  const karte = page.locator("#stundenplanHeute");
  await expect(karte).toContainText("Stundenplan Dienstag");
  const fach = await karte.locator('[data-act="goFach"]').first().getAttribute("data-v");
  await karte.locator('[data-act="goFach"]').first().click();
  expect(await page.evaluate(() => ({ tab: UI.tab, mode: UI.mode, fach: UI.fach }))).toEqual({ tab: "erfassen", mode: "beob", fach });

  // Eintragen in den Einstellungen
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="stundenplan"]');
  const feld = page.locator('[data-chg="spFeld"][data-t="B"][data-i="0"]');
  await feld.fill("Mathe");
  await feld.dispatchEvent("change");
  await expect(feld).toHaveClass(/spok/);
  expect(await page.evaluate(() => S.meta.stundenplan.B[0])).toBe("Mathe");
});

test("Klassenorganisation: Daten aus Dateien werden bereinigt", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const r = await page.evaluate(() => ({
    l: listenBereinigen([null, "x", { id: "<x>", titel: 5, betrag: -3, st: { "<b>": { w: "bar", b: 100 }, a1: { w: "bar", b: "12.5" }, a2: { w: "quatsch" } }, kasse: false, frist: "morgen" }]),
    k: kasseBereinigen({ konto: { inhaber: 7, iban: "DE02120300000000202051" }, buchungen: [{ b: 1.5 }, { b: 2e9 }, { id: "b1", d: "2026-10-01", text: "Spende", b: 500 }] }),
    f: fehltageBereinigen([{ k: "a1", d: "2026-03-02" }, { k: "a1", d: "2026-03-02", ganz: false }, { k: "<x>", d: "2026-03-03" }, { k: "a2", d: "gestern" }, { k: "a2", d: "2026-10-05", ganz: false, std: 99, ent: false }]),
    s: stundenplanBereinigen({ n: 20, zeiten: ["08:00", "8 Uhr"], A: ["  Deutsch ", 5], B: "kaputt" }),
  }));
  expect(r.l).toHaveLength(1);
  expect(r.l[0]).toMatchObject({ titel: "Liste", betrag: 0, kasse: false, frist: "", alt: 0, st: { a1: { w: "bar", b: 0, d: "" } } });
  expect(r.l[0].id).toMatch(/^[0-9a-f]{16}$/);
  expect(r.k.konto).toEqual({ inhaber: "", iban: "DE02120300000000202051", bic: "" });
  expect(r.k.buchungen).toEqual([{ id: "b1", d: "2026-10-01", text: "Spende", b: 500, beleg: "" }]);
  expect(r.f).toEqual([
    { k: "a1", d: "2026-03-02", ganz: true, ent: true, std: 0, n: "", sj: "2025/26", hj: 2 },
    { k: "a2", d: "2026-10-05", ganz: false, ent: false, std: 10, n: "", sj: "2026/27", hj: 1 },
  ]);
  expect(r.s.n).toBe(8);
  expect(r.s.zeiten.slice(0, 2)).toEqual(["08:00", ""]);
  expect(r.s.A.slice(0, 2)).toEqual(["Deutsch", ""]);
  expect(r.s.B).toEqual(Array(8).fill(""));
});

test("Los-Liste: gerecht ziehen, Fehlende überspringen, zurücklegen, Gruppen und Großanzeige @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="lose"]');
  await expect(page.locator(".lwrap h3")).toHaveText("Ganze Klasse");
  const n = await page.evaluate(() => S.kinder.length);
  // Ein Kind fehlt heute und wird übersprungen
  const fehlt = await page.evaluate(() => { const k = sortedKids("alle")[0].id; fehltagSetzen(k, today(), { ganz: true }); render(); return k; });
  await expect(page.locator(".losbar .badge, .card .badge").filter({ hasText: "fehlt heute" })).toHaveCount(1);
  // Eine ganze Runde: jedes anwesende Kind genau einmal
  const gezogen = [];
  for (let i = 0; i < n - 1; i++) {
    await page.click('[data-act="losZiehen"]');
    gezogen.push(await page.evaluate(() => UI.losErg.g[0][0]));
  }
  expect(new Set(gezogen).size).toBe(n - 1);
  expect(gezogen).not.toContain("k:" + fehlt);
  await expect(page.locator("main .badge.ok")).toContainText("noch 0 von");
  // Zurück in den Topf: die letzte Ziehung zählt nicht
  await page.click('[data-act="losZurueck"]');
  expect(await page.evaluate(() => losRest(S.lose[0]))).toEqual([gezogen[gezogen.length - 1]]);
  await page.click('[data-act="losZiehen"]');
  // Mehrere auf einmal über die Rundengrenze: neue Runde, keine Doppelten
  await page.click('[data-act="losN"][data-v="3"]');
  await page.click('[data-act="losZiehen"]');
  const r = await page.evaluate(() => UI.losErg);
  expect(r.neu).toBe(true);
  expect(new Set(r.g[0]).size).toBe(3);
  await expect(page.locator(".loserg")).toContainText("neue Runde");
  // Gruppen: 4 je Gruppe, alle Anwesenden genau einmal
  await page.fill('[data-chg="losG"][data-f="n"]', "4");
  await page.selectOption('[data-chg="losG"][data-f="art"]', "je");
  await page.click('[data-act="losGruppen"]');
  const g = await page.evaluate(() => UI.losErg.g);
  expect(g.length).toBe(Math.round((n - 1) / 4));
  expect(g.flat().sort()).toEqual(gezogen.slice().sort());
  expect(Math.max(...g.map((x) => x.length)) - Math.min(...g.map((x) => x.length))).toBeLessThanOrEqual(1);
  await page.click('[data-act="losDruck"]');
  await expect(page.locator("#dlg .page")).toContainText("Gruppe 1");
  await page.keyboard.press("Escape");
  // Großanzeige: Leertaste zieht, Vornamen lassen sich einblenden
  await page.click('[data-act="losGross"]');
  await expect(page.locator("#dlg.dlg-los #losBuehne")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press(" ");
  await expect(page.locator("#losBuehne .losname")).toHaveCount(3);
  await page.click('#dlg [data-act="losN"][data-v="1"]');
  await page.click('#dlg [data-act="losNamenAn"]');
  await page.keyboard.press("Enter");
  const name = await page.evaluate(() => { const k = kidById(UI.losErg.g[0][0].slice(2)); return kurzName(k); });
  await expect(page.locator("#losBuehne .losname")).toHaveText(name);
  await page.click('#dlg [data-act="closeDlg"]');
  await expect(page.locator("#dlg")).not.toHaveClass(/dlg-los/);
  // Verlauf bleibt gespeichert
  expect(await page.evaluate(() => S.lose[0].verlauf.map((v) => v.art))).toEqual(["los", ...Array(n - 2).fill("los"), "los", "gruppen", "los", "los"].slice(-20));
});

test("Los-Liste: eigene Lose, Auswahl von Kindern, Schnellsuche und Löschen eines Kindes", async ({ page }) => {
  await neueKlasse(page);
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="lose"]');
  await page.click('[data-act="losNeu"]');
  await askAntwort(page, "Lesegruppe");
  await expect(page.locator(".lwrap h3")).toHaveText("Lesegruppe");
  await page.check('input[name="losK"][value="wahl"]');
  await page.click('[data-act="losWahl"][data-v="keine"]');
  const [a, b] = await page.evaluate(() => sortedKids("alle").slice(0, 2).map((k) => k.id));
  await page.check(`[data-chg="losKind"][data-k="${a}"]`);
  await page.check(`[data-chg="losKind"][data-k="${b}"]`);
  await page.fill('textarea[data-chg="losFeld"][data-f="eigene"]', "Vorlesen\n\nVorlesen\nTafel wischen");
  await page.locator('textarea[data-chg="losFeld"][data-f="eigene"]').blur();
  const l = await page.evaluate(() => losVon(UI.los));
  expect(l.kinder).toEqual([a, b]);
  expect(l.eigene).toEqual(["Vorlesen", "Tafel wischen"]);
  expect(await page.evaluate(() => losPool(losVon(UI.los)))).toEqual([`k:${a}`, `k:${b}`, "t:Vorlesen", "t:Tafel wischen"]);
  await page.click('[data-act="losReihe"]');
  await expect(page.locator(".losreihe li")).toHaveCount(4);
  // Schnellsuche öffnet die Großanzeige dieser Liste
  await page.keyboard.press("Control+k");
  await page.fill("#suIn", "auslosen lese");
  await page.keyboard.press("Enter");
  await expect(page.locator("#dlg.dlg-los")).toContainText("Lesegruppe");
  await page.click('#dlg [data-act="closeDlg"]');
  // Verlässt ein Kind die Klasse, verschwindet es aus Auswahl, Runde und Verlauf
  await page.evaluate((k) => { const l = losVon(UI.los); l.gezogen = ["k:" + k]; kindLoeschen(k); }, a);
  const nach = await page.evaluate(() => losVon(UI.los));
  expect(nach.kinder).toEqual([b]);
  expect(nach.gezogen).toEqual([]);
  expect(JSON.stringify(nach.verlauf)).not.toContain(a);
  // Bereinigen: Unsinn fliegt raus, ohne Listen gibt es „Ganze Klasse“
  const r = await page.evaluate(() => ({
    leer: loseBereinigen("x"),
    l: loseBereinigen([{ id: "<x>", name: 3, kinder: ["S01", "<b>"], eigene: ["a", "a", 7, " "], fair: 0, gezogen: ["k:S01", "x:1", "t:"], verlauf: [{ t: 1, art: "los", g: [["k:S01", "<x>"]] }, { t: 2, art: "boom", g: [] }] }]),
  }));
  expect(r.leer).toHaveLength(1);
  expect(r.leer[0]).toMatchObject({ name: "Ganze Klasse", kinder: null, fair: true, fehlt: true });
  expect(r.l[0]).toMatchObject({ name: "Lose", kinder: ["S01"], eigene: ["a"], fair: true, gezogen: ["k:S01"], verlauf: [{ t: 1, art: "los", g: [["k:S01"]] }] });
});

test("GiroCode: QR-Code hat Größe, Suchmuster, Taktlinien und Formatinformation an der richtigen Stelle", async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => [1, 40, 150, 330].map((n) => {
    const Q = qrMatrix("x".repeat(n)), N = Q.length, v = (N - 17) / 4;
    const finder = (r0, c0) => [0, 1, 2, 3, 4, 5, 6].every((i) => [0, 1, 2, 3, 4, 5, 6].every((j) => Q[r0 + i][c0 + j] === (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))));
    const takt = [...Array(N - 16).keys()].every((i) => Q[6][i + 8] === ((i + 8) % 2 === 0) && Q[i + 8][6] === ((i + 8) % 2 === 0));
    // Beide Kopien der Formatinformation stimmen überein
    const f1 = [0, 1, 2, 3, 4, 5, 7, 8].map((r) => Q[r][8]).concat([7, 5, 4, 3, 2, 1, 0].map((c) => Q[8][c]));
    const f2 = [...Array(8).keys()].map((i) => Q[8][N - 1 - i]).concat([...Array(7).keys()].map((i) => Q[N - 7 + i][8]));
    return { v, ganz: Number.isInteger(v), finder: finder(0, 0) && finder(0, N - 7) && finder(N - 7, 0), takt, format: f1.join() === f2.join(), dunkel: Q[N - 8][8] };
  }));
  expect(r.map((x) => x.v)).toEqual([1, 3, 8, 13]); // Kapazität bei Fehlerkorrektur M
  for (const x of r) expect(x).toMatchObject({ ganz: true, finder: true, takt: true, format: true, dunkel: true });
  expect(await page.evaluate(() => qrMatrix("x".repeat(900)))).toBeNull();
});

test("Dienste: Plan rolliert fair, „Heute“ nennt Vertretungen und Tausch gilt nur für eine Runde @handy", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page, { demo: false });
  await page.evaluate(() => {
    S.kinder = Array.from({ length: 12 }, (_, i) => ({ id: "S" + pad(i + 1), vorname: "Kind" + (i + 1), nachname: "", jgst: 1, gruppe: "A", klasse: "", faecherNur: [], begabt: [] }));
    save(); render();
  });
  await page.click('nav.tabs button[data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="dienste"]');
  await page.click('[data-act="dVorschlag"]');
  const r = await page.evaluate(() => {
    const A = S.dienste.aemter, plaetze = A.reduce((s, a) => s + a.n, 0), zaehl = {}, aemter = {};
    for (let p = 0; p < 12; p++) for (const x of dienstPlan(p)) {
      zaehl[x.k.id] = (zaehl[x.k.id] || 0) + 1;
      (aemter[x.k.id] = aemter[x.k.id] || new Set()).add(x.a.id);
    }
    const doppelt = [0, 1, 2, 3].some((p) => new Set(dienstPlan(p).map((x) => x.k.id)).size !== plaetze);
    return { plaetze, zaehl: Object.values(zaehl), verschiedene: Math.min(...Object.values(aemter).map((s) => s.size)), doppelt,
      jetzt: dienstRunde("2026-10-20"), naechste: dienstRunde("2026-10-27"), wochenende: dienstRunde("2026-10-25"), zeit: rundeZeit(1) };
  });
  expect(r.plaetze).toBe(8);
  expect(new Set(r.zaehl)).toEqual(new Set([8])); // 12 Runden × 8 Plätze ÷ 12 Kinder
  expect(r.verschiedene).toBeGreaterThan(1); // niemand hat immer denselben Dienst
  expect(r.doppelt).toBe(false);
  expect([r.jetzt, r.naechste, r.wochenende]).toEqual([0, 1, 0]);
  expect(r.zeit).toEqual({ von: "2026-10-26", bis: "2026-10-30" });
  // Ferien: die Herbstferien zählen nicht, danach kommt die nächste Runde dran
  expect(await page.evaluate(() => [S.dienste.ferien, dienstRunde("2026-11-03"), dienstRunde("2026-11-10"), rundeZeit(2)]))
    .toEqual([true, 2, 2, { von: "2026-11-09", bis: "2026-11-13" }]);
  await page.uncheck('[data-chg="dFerien"]');
  expect(await page.evaluate(() => [dienstRunde(today()), dienstRunde("2026-11-10")])).toEqual([0, 3]);
  await page.check('[data-chg="dFerien"]');
  expect(await page.evaluate(() => [dienstRunde(today()), dienstRunde("2026-11-10")])).toEqual([0, 2]);

  // Tausch: nur in dieser Runde, das andere Kind übernimmt den freien Platz
  const vorher = await page.evaluate(() => dienstPlan(0).map((x) => x.k.id));
  const frei = await page.evaluate(() => dienstKinder().map((k) => k.id).find((id) => !dienstPlan(0).some((x) => x.k.id === id)));
  const feld = page.locator('[data-chg="dTausch"]').first();
  await feld.selectOption(vorher[2]);
  let nachher = await page.evaluate(() => dienstPlan(0).map((x) => x.k.id));
  expect(nachher[0]).toBe(vorher[2]);
  expect(nachher[2]).toBe(vorher[0]);
  expect(new Set(nachher).size).toBe(8);
  await page.locator('[data-chg="dTausch"]').first().selectOption(frei);
  nachher = await page.evaluate(() => dienstPlan(0).map((x) => x.k.id));
  expect(nachher[0]).toBe(frei);
  expect(nachher).not.toContain(vorher[2]); // wer vorher auf dem Platz war, hat diese Runde frei
  expect(await page.evaluate(() => dienstPlan(1).some((x) => x.hand))).toBe(false);
  await page.click('[data-act="dTauschWeg"]');
  expect(await page.evaluate(() => dienstPlan(0).map((x) => x.k.id))).toEqual(vorher);

  // Pause: Kind fällt aus dem Plan
  await page.click(`[data-act="dAus"][data-k="${vorher[0]}"]`);
  expect(await page.evaluate((id) => dienstKinder().some((k) => k.id === id), vorher[0])).toBe(false);
  await page.click(`[data-act="dAus"][data-k="${vorher[0]}"]`);

  // Heute: Kind fehlt → Vertretung
  await page.evaluate((id) => { fehltagSetzen(id, today(), { ganz: true, ent: true }); render(); }, vorher[0]);
  await page.click('nav.tabs button[data-v="heute"]');
  const karte = page.locator("#diensteHeute");
  await expect(karte).toContainText("Tafeldienst");
  await expect(karte.locator("s")).toHaveCount(1);
  const vertretung = await page.evaluate(() => { const p = dienstRunde(today()); return dienstVertretung(p, dienstPlan(p), today())[0].id; });
  await expect(karte.locator('b[title="Vertretung"]')).toHaveText(vertretung);

  // Plan verschieben und Aushang drucken
  await page.click('[data-act="lTab"][data-v="dienste"]');
  await page.click('[data-act="dVersatz"][data-v="-1"]');
  expect(await page.evaluate(() => dienstRunde(today()))).toBe(-1);
  await page.click('[data-act="printDienste"]');
  await expect(page.locator("#dlg")).toContainText("Unsere Dienste");
  await expect(page.locator("#dlg")).toContainText("Kind1");

  // Kind löschen räumt Reihenfolge, Pause und Tausch auf
  await page.evaluate(() => { S.dienste.reihe = ["S02", "S01"]; S.dienste.aus = ["S01"]; S.dienste.tausch = { 3: { [S.dienste.aemter[0].id + "|0"]: "S01" } }; kindLoeschen("S01"); });
  expect(await page.evaluate(() => [S.dienste.reihe, S.dienste.aus, S.dienste.tausch])).toEqual([["S02"], [], {}]);
});

test("Dienste: Daten aus Dateien werden bereinigt", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const r = await page.evaluate(() => diensteBereinigen({
    aemter: [null, { id: "a1", name: " Tafel ", n: 9, zeichen: "🧽" }, { id: "a1", name: 5, n: -1 }, { id: "x|y", name: "<b>" }],
    rhythmus: "jahr", start: "morgen", versatz: "3", reihe: ["S01", "S01", "<x>"], aus: "S02",
    tausch: { 2: { "a1|0": "S03", "a1|7": "S04", "zz|0": "S05", "a1|1": "<i>" }, abc: { "a1|0": "S01" }, "-1": {} },
  }));
  expect(r.aemter).toHaveLength(3);
  expect(r.aemter[0]).toEqual({ id: "a1", name: "Tafel", zeichen: "🧽", n: 4 });
  expect(r.aemter[1]).toMatchObject({ name: "Dienst", n: 1 });
  expect(r.aemter[1].id).not.toBe("a1");
  expect(r.aemter[2].id).not.toContain("|");
  expect(r).toMatchObject({ rhythmus: "woche", start: "", versatz: 3, reihe: ["S01"], aus: [], tausch: { 2: { "a1|0": "S03" } } });
  expect(Object.keys(r.tausch)).toEqual(["2"]);
});

test("Ferien und Feiertage: Kalender für Bayern, eigene freie Tage und Druck @handy", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page);
  const r = await page.evaluate(() => ({
    ostern: [2024, 2025, 2026, 2027, 2028, 2029, 2030].map(osterSonntag),
    sortiert: FERIEN_BY.every((f, i) => f.von <= f.bis && (!i || FERIEN_BY[i - 1].bis < f.von)),
    tage: ["2026-11-03", "2026-11-18", "2026-12-08", "2027-05-06", "2027-01-06", "2026-10-24", "2026-10-20"].map((d) => [kalTag(d).name, schulfrei(d)]),
    sj: ["2024/25", "2025/26", "2026/27", "2027/28", "2028/29", "2029/30", "2030/31"].map((sj) => { const k = kalSchuljahr(sj); return [k.erster, k.letzter, k.bekannt, k.eintraege.filter((e) => e.art === "ferien").length]; }),
    schultage: kalSchuljahr("2026/27").schultage,
  }));
  expect(r.ostern).toEqual(["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2028-04-16", "2029-04-01", "2030-04-21"]);
  expect(r.sortiert).toBe(true);
  expect(r.tage).toEqual([["Herbstferien", true], ["Buß- und Bettag", true], ["", false], ["Christi Himmelfahrt", true], ["Heilige Drei Könige · Weihnachtsferien", true], ["", true], ["", false]]);
  expect(r.sj[2]).toEqual(["2026-09-15", "2027-07-30", true, 6]);
  expect(r.sj.slice(0, 6).every((x) => x[2] && x[3] === 6)).toBe(true);
  expect(r.sj[6][2]).toBe(false); // ab 2030/31 noch nicht hinterlegt
  expect(r.schultage).toBe(185);

  // Heute: Countdown bis zu den Herbstferien
  await expect(page.locator("#ferienHeute")).toContainText("Herbstferien");
  await expect(page.locator("#ferienHeute")).toContainText("noch 9 Schultage mit heute");
  await expect(page.locator("#ferienHeute")).toContainText("Buß- und Bettag");

  // Einstellungen → Ferien & Feiertage: Übersicht, Monate, eigener freier Tag
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="ferien"]');
  await expect(page.locator(".kaltab")).toContainText("Weihnachtsferien");
  await expect(page.locator(".kalm")).toHaveCount(12);
  await expect(page.locator(".kalm td.hz")).toHaveText("20");
  await page.fill("#kfVon", "2026-10-23");
  await page.fill("#kfName", "Pädagogischer Tag");
  await page.click('[data-act="kalFreiNeu"]');
  expect(await page.evaluate(() => [kalTag("2026-10-23").eigen, kalSchuljahr("2026/27").schultage, S.meta.freieTage.length])).toEqual(["Pädagogischer Tag", 184, 1]);
  await expect(page.locator(".kaltab")).toContainText("freier Tag der Schule");
  await page.click('[data-act="printKalender"]');
  await expect(page.locator("#dlg .page")).toContainText("Ferien und Feiertage 2026/27");
  await expect(page.locator("#dlg .page")).toContainText("Pädagogischer Tag");
  await expect(page.locator("#dlg .page .kalm")).toHaveCount(12);
  await page.keyboard.press("Escape");
  // eigene freie Tage bleiben nach dem Neuladen erhalten und lassen sich löschen
  await page.locator('.kaltab [data-act="kalFreiWeg"]').click();
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.meta.freieTage)).toEqual([]);
  const b = await page.evaluate(() => freieTageBereinigen([null, { von: "2026-12-01", bis: "2026-11-01", name: "<b>x</b>".repeat(20) }, { von: "morgen" }, { id: "f1", von: "2027-03-01", bis: "2027-03-02", name: "" }]));
  expect(b).toHaveLength(2);
  expect(b[0]).toMatchObject({ von: "2026-12-01", bis: "2026-12-01" });
  expect(b[0].name).toHaveLength(60);
  expect(b[1]).toEqual({ id: "f1", von: "2027-03-01", bis: "2027-03-02", name: "schulfrei" });

  // Fehltage über mehrere Tage: nur Schultage, die Herbstferien zählen nicht
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="fehltage"]');
  const k = await page.evaluate(() => sortedKids("alle")[0].id);
  await page.selectOption("#fK", k);
  await page.fill("#fD", "2026-10-29");
  await page.fill("#fB", "2026-11-10");
  await page.click('[data-act="fehltagNeu"]');
  await expect(page.locator("dialog[open]")).toContainText("4 Schultage");
  await page.click("#msgJa");
  expect(await page.evaluate((k) => S.fehltage.filter((f) => f.k === k && f.d >= "2026-10-29" && f.d <= "2026-11-10").map((f) => f.d), k))
    .toEqual(["2026-10-29", "2026-10-30", "2026-11-09", "2026-11-10"]);
  await page.fill("#fD", "2026-11-04");
  await page.click('[data-act="fehltagNeu"]');
  await expect(page.locator("dialog[open]")).toContainText("schulfrei (Herbstferien)");
  await page.click("#msgNein");

  // LEG-Planer: Vorschlag ist der nächste Schultag, Warnung bei schulfreiem Termin
  await page.click('nav.tabs [data-v="export"]');
  await page.click('[data-act="terminFolge"]');
  await expect(page.locator("#tfD")).toHaveValue("2026-10-27");
  await page.fill("#tfD", "2026-11-18");
  await expect(page.locator("#tfFrei")).toContainText("Buß- und Bettag");
  await page.click('#tff button[type="submit"]');
  await expect(page.locator(".kalhin").first()).toContainText("Buß- und Bettag");

  // Diensteplan aus der Zeit vor dem Ferienkalender: die laufende Runde bleibt gleich
  const d = await page.evaluate(() => { const D = diensteBereinigen({ aemter: [{ id: "a1", name: "Tafel", n: 1 }], rhythmus: "woche", start: "2026-09-14", versatz: 0 });
    return [D.ferien, dienstRunde("2026-10-20", D), dienstRunde("2026-11-03", D), dienstRunde("2026-11-09", D), diensteBereinigen({ ferien: false }).ferien]; });
  expect(d).toEqual([true, 5, 7, 7, false]);
});

test("LEG-Planer: höchstens n Termine pro Tag, Rest an den nächsten Schultagen", async ({ page }) => {
  await neueKlasse(page);
  // Planung ohne Oberfläche: Freitag 30.10.2026, danach Herbstferien bis 6.11. → weiter am Montag 9.11.
  const p = await page.evaluate(() => legTerminPlan(7, { tag: "2026-10-30", start: 14 * 60, dauer: 20, pause: 10, max: 3, bis: "18:00" }).liste);
  expect(p.map((x) => x.d)).toEqual(["2026-10-30", "2026-10-30", "2026-10-30", "2026-11-09", "2026-11-09", "2026-11-09", "2026-11-10"]);
  expect(p.map((x) => x.z)).toEqual(["14:00", "14:30", "15:00", "14:00", "14:30", "15:00", "14:00"]);
  // Späteste Uhrzeit begrenzt ebenfalls, auch ohne Höchstzahl
  const q = await page.evaluate(() => legTerminPlan(4, { tag: "2026-11-10", start: 17 * 60, dauer: 20, pause: 5, max: 0, bis: "18:00" }).liste);
  expect(q).toEqual([{ d: "2026-11-10", z: "17:00" }, { d: "2026-11-10", z: "17:25" }, { d: "2026-11-11", z: "17:00" }, { d: "2026-11-11", z: "17:25" }]);
  expect(await page.evaluate(() => legTerminPlan(1, { tag: "2026-11-10", start: 17 * 60 + 50, dauer: 20, pause: 0, max: 0, bis: "18:00" }).fehler)).toBeTruthy();

  await page.click('nav.tabs [data-v="export"]');
  const n = await page.evaluate(() => sortedKids(UI.expJgst).length);
  await page.click('[data-act="terminFolge"]');
  await expect(page.locator("#tfMax")).toHaveValue("8");
  await expect(page.locator("#tfBis")).toHaveValue("18:00");
  await page.fill("#tfD", "2026-11-10");
  await page.fill("#tfMax", "2");
  await expect(page.locator("#tfPlan")).toContainText(`an ${Math.ceil(n / 2)} Tag`);
  await page.click('#tff button[type="submit"]');
  const t = await page.evaluate(() => sortedKids(UI.expJgst).map((k) => terminVon(k)));
  expect(t.every(Boolean)).toBe(true);
  const proTag = {};
  for (const x of t) proTag[x.d] = (proTag[x.d] || 0) + 1;
  expect(Math.max(...Object.values(proTag))).toBeLessThanOrEqual(2);
  expect(await page.evaluate((tage) => tage.every((d) => !schulfrei(d)), Object.keys(proTag))).toBe(true);
  expect(await page.evaluate(() => S.meta.legTermin.max)).toBe(2);
  // Beim nächsten Öffnen stehen die zuletzt gewählten Werte im Fenster
  await page.click('[data-act="terminFolge"]');
  await expect(page.locator("#tfMax")).toHaveValue("2");
});

test("Ferien: „Heute“, Klassenbuch und Dienste an einem Ferientag", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-03T09:00:00")); // Herbstferien
  await neueKlasse(page);
  await expect(page.locator("#ferienHeute")).toContainText("Heute ist schulfrei: Herbstferien");
  await expect(page.locator("#ferienHeute")).toContainText("Montag, 09.11.2026");
  await expect(page.locator("#anwesenheit")).toHaveCount(0);
  await expect(page.locator("#klassenbuchHeute")).toHaveCount(0);
  await expect(page.locator("#diensteHeute")).toHaveCount(0);
  await expect(page.locator(".hcard", { hasText: "Fokustag" }).first()).toContainText("kein Schultag");
  await page.click('nav.tabs [data-v="klassenbuch"]');
  await expect(page.locator(".kbtag.frei")).toHaveCount(5);
  await expect(page.locator(".kbtag").first()).toContainText("Herbstferien");
  await expect(page.locator(".kbrow")).toHaveCount(0);
  await page.click('[data-act="printKbWoche"]');
  await expect(page.locator("#dlg .page")).toContainText("schulfrei: Herbstferien");
  await page.keyboard.press("Escape");
  await page.click('[data-act="kbWoche"][data-v="7"]');
  await expect(page.locator(".kbtag.frei")).toHaveCount(0);
  await page.click('nav.tabs [data-v="erfassen"]');
  await expect(page.locator(".badge", { hasText: "Herbstferien" })).toBeVisible();
});

test("Klassenbuch: Stunde mit Lernzielen eintragen, Lehrplanbezug ansehen und drucken @handy", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-20T09:00:00")); // ein Dienstag
  await neueKlasse(page);
  await page.evaluate(() => { S.klassenbuch = S.klassenbuch.filter((e) => e.d < "2026-10-20"); render(); });
  const karte = page.locator("#klassenbuchHeute");
  await expect(karte).toContainText("0 von 5 eingetragen");
  await karte.locator('[data-act="kbEdit"][data-s="1"]').click();
  await expect(page.locator("#kbFach")).toHaveValue("Mathematik");
  await page.fill("#kbThema", "Zehnerübergang mit dem Rechenschiff");
  await page.fill("#kbHa", "Arbeitsheft S. 14");
  await page.fill("#kbQ", "Zahlen zerlegen");
  await page.locator("#kbL .kbit").first().click();
  await expect(page.locator("#kbSel .kblz")).toHaveCount(1);
  await page.click('#kbf button[type="submit"]');
  const e = await page.evaluate(() => { const e = kbVon("2026-10-20", 1); return { e, akt: istAktuell(knoten(e.lz[0])) }; });
  expect(e.e).toMatchObject({ fach: "Mathematik", thema: "Zehnerübergang mit dem Rechenschiff", ha: "Arbeitsheft S. 14", lz: ["M-1.1.6"] });
  expect(e.akt).toBe(true);
  await expect(karte).toContainText("1 von 5 eingetragen");

  // „wie letzte Stunde“ übernimmt die Lernziele der letzten Mathestunde
  await karte.locator('[data-act="kbNeu"]').click();
  await page.fill("#kbFach", "Mathe");
  await page.click("#kbLetzte");
  await expect(page.locator("#kbSel .kblz")).toHaveCount(1);
  await page.click('#dlg [data-act="closeDlg"]');

  // Woche und Lernziele
  await page.click('[data-act="kbGo"]');
  await expect(page.locator(".kbtag.heute .kbrow.ein")).toContainText("Zehnerübergang");
  await page.click('[data-act="kbTab"][data-v="lernziele"]');
  await page.click('[data-act="kbFach"][data-v="Mathematik"]');
  const zeile = page.locator('[data-act="kbLzInfo"][data-v="M-1.1.6"]');
  await expect(zeile).not.toHaveClass(/offen/);
  await zeile.click();
  await expect(page.locator("#dlg")).toContainText("Zehnerübergang mit dem Rechenschiff");
  await page.click("#kbBeob");
  expect(await page.evaluate(() => ({ tab: UI.tab, fach: UI.fach }))).toEqual({ tab: "erfassen", fach: "Mathematik" });

  // Druck: Woche und Lehrplanbezug vollständig
  const html = await page.evaluate(() => kbWocheSeite("2026-10-19") + kbLzSeite("Mathematik", "sj") + kbLzSeite("Deutsch", "2"));
  expect(html).not.toMatch(/undefined|NaN|\[object /);
  expect(html).toContain("Zehnerübergang mit dem Rechenschiff");
  expect(html).toContain("Zahlen zerlegen und Zerlegungen erklären");
  expect((html.match(/<section class="page/g) || []).length).toBe(3);

  // Bemerkung zum Tag und Löschen eines Eintrags
  await page.evaluate(() => { UI.tab = "klassenbuch"; UI.kbTab = "woche"; render(); });
  await page.locator('.kbtag.heute [data-act="kbEdit"][data-s="0"]').click();
  await page.fill("#kbN", "Wandertag ab der 3. Stunde");
  await page.click('#kbf button[type="submit"]');
  await expect(page.locator(".kbtag.heute .kbbem")).toContainText("Wandertag");
  await page.locator('.kbtag.heute [data-act="kbEdit"][data-s="1"]').click();
  await page.click("#kbWeg");
  await page.click("#msgJa");
  expect(await page.evaluate(() => kbVon("2026-10-20", 1))).toBeNull();
});

test("Klassenbuch: Daten aus Dateien werden bereinigt und Kürzel im Raster wandern mit", async ({ page }) => {
  await neueKlasse(page, { demo: false });
  const r = await page.evaluate(() => klassenbuchBereinigen([null, "x", { d: "gestern", thema: "a" }, { d: "2026-10-20", std: 99, fach: " Mathe ", lz: ["M-1.1.1", "M-1.1.1", "<b>", 5] },
    { d: "2026-10-20", std: 8, thema: "doppelt" }, { d: "2026-10-19", std: 2 }, { id: "k1", d: "2026-10-19", std: -3, n: "Wandertag" }]));
  expect(r).toEqual([
    { id: "k1", d: "2026-10-19", std: 0, fach: "", thema: "", ha: "", n: "Wandertag", lz: [] },
    { id: expect.stringMatching(/^[0-9a-f]{16}$/), d: "2026-10-20", std: 8, fach: "Mathe", thema: "", ha: "", n: "", lz: ["M-1.1.1"] },
  ]);
  const lz = await page.evaluate(() => {
    S.klassenbuch = [{ id: "k1", d: "2026-10-20", std: 1, fach: "Mathematik", thema: "", ha: "", n: "", lz: ["M-1.1.1"] }];
    CHG.compId({ dataset: { i: S.raster.findIndex((x) => x.id === "M-1.1.1") }, value: "M-1.1.1x" });
    return S.klassenbuch[0].lz;
  });
  expect(lz).toEqual(["M-1.1.1x"]);
});

test("Klassenrat: Briefkasten, Sitzung mit Rollen, Abstimmung, Beschluss und Protokoll @handy", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { S.klassenrat = krLeer(); save(); });
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="klassenrat"]');
  await page.click('[data-act="krTab"][data-v="anliegen"]');
  // Zwei Anliegen in den Briefkasten, eins davon ein Lob
  await page.click('[data-act="krArt"][data-v="lob"]');
  await page.fill("#krText", "Ich lobe Ben fürs Helfen.");
  await page.press("#krText", "Enter");
  await page.click('[data-act="krArt"][data-v="problem"]');
  await page.fill("#krText", "In der Garderobe wird gedrängelt.");
  await page.selectOption("#krVon", "S02");
  await page.click('[data-act="krNeu"]');
  expect(await page.evaluate(() => krBriefkasten().map((a) => [a.art, a.von]))).toEqual([["lob", ""], ["problem", "S02"]]);
  // Neue Sitzung übernimmt den Briefkasten und verteilt vier Rollen an verschiedene Kinder
  await page.click('[data-act="krTab"][data-v="sitzung"]');
  await page.click('[data-act="krSitzungNeu"]');
  const s = await page.evaluate(() => S.klassenrat.sitzungen[0]);
  expect(s.nr).toBe(1);
  expect(new Set(Object.values(s.rollen)).size).toBe(4);
  expect(await page.evaluate(() => krBriefkasten().length)).toBe(0);
  await expect(page.locator(".krpunkt")).toContainText("Garderobe");
  // Die nächste Verteilung macht reihum weiter
  const r2 = await page.evaluate(() => krRollenVerteilen(today()));
  expect(Object.values(r2).some((k) => Object.values(s.rollen).includes(k))).toBe(false);
  // Abstimmen mit Vorschlägen aus der Besprechung
  await page.fill('.krpunkt textarea[data-f="notiz"]', "Ideen:\n- Nacheinander gehen\n- Zwei Gruppen");
  await page.locator('.krpunkt textarea[data-f="notiz"]').blur();
  await page.click('.krpunkt [data-act="krUNeu"]');
  await expect(page.locator("#kruOpt")).toHaveValue("Nacheinander gehen\nZwei Gruppen");
  await page.click('#kruf button[type="submit"]');
  await page.click('[data-act="krZahl"][data-i="1"][data-d="1"]');
  await page.click('[data-act="krGross"]');
  await expect(page.locator("#krGross")).toContainText("Zwei Gruppen");
  await page.click('#krGross [data-act="krZahl"][data-i="1"][data-d="1"]');
  await page.click('#krGross [data-act="krZahl"][data-i="0"][data-d="1"]');
  await expect(page.locator("#krGross .krgm")).toContainText("2 von 3");
  await page.click('#krGross [data-act="closeDlg"]');
  await page.click('[data-act="krUBeschluss"]');
  expect(await page.evaluate(() => S.klassenrat.anliegen.find((a) => a.art === "problem").beschluss)).toBe("Zwei Gruppen");
  // Abschließen und Protokoll drucken
  await page.click('[data-act="krGoS"]');
  await page.click('[data-act="krBlitz"][data-i="0"][data-d="1"]');
  await page.click('[data-act="krZu"]');
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.klassenrat.sitzungen[0].zu)).toBe(true);
  await page.click('[data-act="krPrint"]');
  const prev = page.locator(".druckprev");
  await expect(prev).toContainText("Protokoll Klassenrat 1");
  await expect(prev).toContainText("Zwei Gruppen");
  await expect(prev).toContainText("Ich lobe Ben");
  await expect(prev).not.toContainText("undefined");
  await page.click('#dlg [data-act="closeDlg"]');
  // Im Rückblick der nächsten Sitzung steht der Beschluss
  await page.click('[data-act="krSitzungNeu"]');
  await expect(page.locator(".krh", { hasText: "Rückblick" }).locator("xpath=following-sibling::*[1]")).toContainText("Zwei Gruppen");
});

test("Klassenrat: namentliche Abstimmung, Kind löschen und Daten aus Dateien", async ({ page }) => {
  await neueKlasse(page);
  const r = await page.evaluate(() => {
    const u = { id: "u1", d: today(), frage: "Spiel?", art: "wahl", opt: ["A", "B"], modus: "namen", zahl: [0, 0], namen: { S01: 0, S02: 1, S03: 1 }, s: "", a: "" };
    S.klassenrat.umfragen.push(u);
    const vorher = krErgebnis(u).n;
    kindLoeschen("S02");
    const k = klassenratBereinigen({ anliegen: [{ id: "x", art: "böse", text: "a" }, { id: "y", art: "lob", text: "<b>Hallo</b>", von: 'S"1', s: "gibtsnicht" }],
      sitzungen: [{ id: "s", nr: "x", d: "kaputt", rollen: { leitung: "S01", foo: "S02" }, blitz: [1, -3, "9", 500] }],
      umfragen: [{ opt: ["nur eins"], zahl: [5, 7, 9], namen: { S01: 4, S02: 0 }, modus: "egal" }] });
    const demo = krProtokollSeite(krS("kr1")) + krAushangSeite() + krStimmzettelSeiten(krU("ku2"));
    return { vorher, nachher: krErgebnis(u).n, namen: u.namen, k, demo };
  });
  expect(r.nachher).toEqual(r.vorher);
  expect(r.demo).not.toMatch(/undefined|NaN|\[object /);
  expect(r.demo).toContain("Ballplan nach Wochentagen");
  expect(r.namen).toEqual({ S01: 0, S03: 1 });
  expect(r.k.anliegen).toHaveLength(1);
  expect(r.k.anliegen[0]).toMatchObject({ art: "lob", von: "", s: "" });
  expect(r.k.sitzungen[0].rollen).toEqual({ leitung: "S01", protokoll: "", zeit: "", regel: "" });
  expect(r.k.sitzungen[0].blitz).toEqual([1, 0, 9, 99]);
  expect(r.k.umfragen[0]).toMatchObject({ opt: ["nur eins", ""], zahl: [5, 7], namen: { S02: 0 }, modus: "hand" });
  // Namentlich abstimmen in der Oberfläche
  await page.click('nav.tabs [data-v="listen"]');
  await page.click('[data-act="lTab"][data-v="klassenrat"]');
  await page.click('[data-act="krTab"][data-v="umfragen"]');
  await page.click('[data-act="krUmfrage"][data-v="u1"]');
  await page.click('[data-act="krStimme"][data-k="S04"][data-i="0"]');
  expect(await page.evaluate(() => krErgebnis(krU("u1")).n)).toEqual([2, 2]);
  await expect(page.locator("main")).toContainText("Gleichstand");
  // Stimmzettel und Briefkasten-Zettel lassen sich drucken
  await page.click('[data-act="krModus"][data-v="zettel"]');
  await expect(page.locator(".toast")).toContainText("zurück");
  await page.click('[data-act="krZettel"]');
  await expect(page.locator(".druckprev .krz").first()).toContainText("Ich wünsche mir");
});

test("Raster: Bewertungsebene pauschal für ein Fach und einen Lernbereich festlegen", async ({ page }) => {
  await neueKlasse(page);
  await page.evaluate(() => { ACT.tab({ dataset: { v: "raster" } }); UI.rF = "Deutsch"; render(); });
  const vorher = await page.evaluate(() => S.eintraege.filter((e) => knoten(e.c)?.fach === "Deutsch").length);
  const leiste = page.locator(".rebene");
  await expect(leiste).toContainText("Bewertungsebene in");
  // ganzes Fach auf Kompetenzen
  await leiste.locator('[data-e="2"]').click();
  await expect(page.locator("#msgJa")).toContainText("Kompetenzen");
  await page.click("#msgJa");
  await expect(leiste.locator('[data-e="2"]')).toHaveClass(/on/);
  const k = await page.evaluate(() => {
    const d = S.raster.filter((r) => r.fach === "Deutsch");
    return {
      falsch: d.filter((r) => bewertbar(r) && hatKinder(r) && ebeneVon(r) !== 2).length,
      kOhne: d.filter((r) => ebeneVon(r) === 2 && hatKinder(r) && !r.hier).length,
      tief: d.filter((r) => bewertbar(r) && ebeneVon(r) > 2).length,
      n: S.eintraege.filter((e) => knoten(e.c)?.fach === "Deutsch").length,
    };
  });
  expect(k).toEqual({ falsch: 0, kOhne: 0, tief: 0, n: vorher });
  // Erfassen zeigt in Deutsch nur noch Kompetenzen (oder kleinere Bereiche ohne Unterbereiche)
  expect(await page.evaluate(() => S.raster.filter((r) => r.fach === "Deutsch" && bewertbar(r)).every((r) => ebeneVon(r) <= 2))).toBe(true);

  // ein Lernbereich wieder feiner: dort auf Kompetenzerwartungen
  const lb = await page.evaluate(() => wurzeln("Deutsch").find((r) => nachfahren(r.id).some((x) => ebeneVon(x) === 3 && hatKinder(x))).id);
  await page.click(`.rz[data-v="${lb}"]`);
  const detail = page.locator(".rinline");
  await detail.locator('[data-act="rEbene"][data-e="3"]').click();
  await page.click("#msgJa");
  const ke = await page.evaluate((lb) => ({
    lb: nachfahren(lb).filter(bewertbar).every((r) => ebeneVon(r) >= 3),
    andere: S.raster.filter((r) => r.fach === "Deutsch" && r.hier && !nachfahren(lb).includes(r)).every((r) => ebeneVon(r) === 2),
  }), lb);
  expect(ke).toEqual({ lb: true, andere: true });
  await expect(leiste).toContainText("gemischt");

  // Abbrechen ändert nichts, „einzeln“ bewertet wieder bis zur untersten Ebene
  await leiste.locator('[data-e="4"]').click();
  await page.click("#msgNein");
  expect(await page.evaluate(() => S.raster.some((r) => r.fach === "Deutsch" && r.hier))).toBe(true);
  await leiste.locator('[data-e="4"]').click();
  await page.click("#msgJa");
  expect(await page.evaluate(() => S.raster.some((r) => r.fach === "Deutsch" && r.hier))).toBe(false);
  await expect(leiste.locator('[data-e="4"]')).toHaveClass(/on/);
});

test("Kind: Kompetenzen im Detail bis zur Bewertungsebene, Überblick je Ebene und Zeilen ausblenden", async ({ page }) => {
  await neueKlasse(page);
  // Deutsch wird auf Kompetenzen bewertet, ein Lernbereich feiner auf Kompetenzerwartungen.
  const lb = await page.evaluate(() => {
    const d = S.raster.filter((r) => r.fach === "Deutsch");
    ebeneSetzen(d, 2);
    const lb = wurzeln("Deutsch").find((r) => nachfahren(r.id).some((x) => ebeneVon(x) === 3 && hatKinder(x)));
    ebeneSetzen(nachfahren(lb.id), 3);
    save();
    ACT.tab({ dataset: { v: "kind" } });
    UI.bOffen = { Deutsch: true };
    render();
    return lb.id;
  });
  const karte = page.locator(".card", { hasText: "Kompetenzen im Detail" });
  const zeilen = karte.locator("table.btree tr[data-id]");
  const ebenen = () => page.evaluate(() => [...document.querySelectorAll("table.btree tr[data-id]")].map((t) => ({ id: t.dataset.id, eb: ebeneVon(knoten(t.dataset.id)) })));
  // Standard: bis zur Bewertungsebene, also K, im feineren Lernbereich KE, darunter nichts.
  await expect(karte.locator('[data-act="bTiefe"][data-v="0"]')).toHaveClass(/on/);
  let z = await ebenen();
  expect(z.some((x) => x.eb === 4)).toBe(false);
  const inLb = await page.evaluate((lb) => nachfahren(lb).map((r) => r.id), lb);
  expect(z.filter((x) => x.eb === 3).every((x) => inLb.includes(x.id))).toBe(true);
  expect(z.some((x) => x.eb === 3)).toBe(true);
  // Überblick bis LB: nur Lernbereiche, gemerkt in S.meta.kompBaum.
  await karte.locator('[data-act="bTiefe"][data-v="1"]').click();
  z = await ebenen();
  expect(z.every((x) => x.eb === 1)).toBe(true);
  expect(await page.evaluate(() => S.meta.kompBaum)).toEqual({ tiefe: 1, aus: [] });
  // einen Lernbereich einzeln aufklappen
  await karte.locator(`[data-act="bOpen"][data-v="${lb}"]`).click();
  z = await ebenen();
  expect(z.some((x) => x.eb === 2)).toBe(true);
  // alles, dann Lernbereiche und Kompetenzen ausblenden: Kompetenzerwartungen und Teilbereiche bleiben
  await karte.locator('[data-act="bTiefe"][data-v="4"]').click();
  await karte.locator('[data-act="bEbene"][data-v="1"]').click();
  await karte.locator('[data-act="bEbene"][data-v="2"]').click();
  z = await ebenen();
  expect(z.length).toBeGreaterThan(0);
  expect(z.every((x) => x.eb >= 3)).toBe(true);
  expect(await page.evaluate(() => S.meta.kompBaum)).toEqual({ tiefe: 4, aus: [1, 2] });
  // Eine Ebene bleibt immer sichtbar.
  const da = await page.evaluate(() => [...document.querySelectorAll('[data-act="bEbene"]')].map((b) => +b.dataset.v));
  for (const e of da.filter((e) => e > 3)) await karte.locator(`[data-act="bEbene"][data-v="${e}"]`).click();
  await expect(karte.locator('[data-act="bEbene"][data-v="3"]')).toBeDisabled();
  // Auswahl bleibt nach Reiterwechsel erhalten.
  await page.click('nav.tabs [data-v="heute"]');
  await page.evaluate(() => { ACT.tab({ dataset: { v: "kind" } }); UI.bOffen = { Deutsch: true }; render(); });
  await expect(karte.locator('[data-act="bTiefe"][data-v="4"]')).toHaveClass(/on/);
  await expect(zeilen.first()).toBeVisible();
});

// ---------- Code-Prüfung November 2026: Datenschutz und Sicherheit ----------
test("Beispielklasse liegt in den letzten Schulwochen (wirkt an jedem Tag aktuell)", async ({ page }) => {
  await neueKlasse(page);
  const r = await page.evaluate(() => {
    const ds = S.eintraege.map((e) => e.d).sort();
    let gestern = today(); do gestern = kbPlus(gestern, -1); while (schulfrei(gestern));
    return { letzt: ds[ds.length - 1], gestern, tage: new Set(ds).size, frei: ds.some((d) => schulfrei(d)), krAlt: S.klassenrat.anliegen.every((a) => a.d < today()) };
  });
  // Bewertet wurde bis zum letzten Schultag vor heute, an höchstens 23 Schultagen (auch in den Ferien gültig)
  expect(r.letzt).toBe(r.gestern);
  expect(r.tage).toBeLessThanOrEqual(23);
  expect(r.tage).toBeGreaterThan(15);
  expect(r.frei).toBe(false);
  expect(r.krAlt).toBe(true);
});

test("Passwortstärke wird angezeigt, blockiert aber nichts", async ({ page }) => {
  await page.goto(URL);
  const st = await page.evaluate(() => ["", "1234567", "Sommer2026", "passwort1", "Kx7#mQ2!", "Tafel Birne Wolke Sieben", "a9$Lp2!qR7#vX4"].map((p) => { const r = pwStaerke(p); return r && r.text; }));
  expect(st).toEqual([null, "sehr schwach", "schwach", "sehr schwach", "mittel", "sehr stark", "sehr stark"]);
  await page.click('[data-act="startNew"]');
  await page.fill("#pw1", "Sommer2026");
  await expect(page.locator(".pwmeter")).toContainText("Stärke: schwach");
  await page.fill("#pw1", "Tafel Birne Wolke Sieben");
  await expect(page.locator(".pwmeter")).toContainText("Stärke: sehr stark");
  // Wiederholungsfeld bekommt keine Anzeige
  await page.fill("#pw2", "x");
  await expect(page.locator(".pwmeter")).toHaveCount(1);
});

test("Sichtschutz verdeckt alles, Strg+L sperrt, Sperrzeit ist einstellbar", async ({ page }) => {
  await neueKlasse(page);
  await page.click('[data-act="sichtschutz"]');
  await expect(page.locator("#sichtschutz")).toBeVisible();
  await page.click("#sichtschutz");
  await expect(page.locator("#sichtschutz")).toHaveCount(0);
  await page.keyboard.press("Control+Shift+S");
  await expect(page.locator("#sichtschutz")).toBeVisible();
  await page.keyboard.press("Control+Shift+S");
  await expect(page.locator("#sichtschutz")).toHaveCount(0);
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="daten"]');
  await page.selectOption('select[data-chg="sperreMin"]', "5");
  expect(await page.evaluate(() => [S.meta.sperreMin, sperreMin()])).toEqual([5, 5]);
  await page.evaluate(() => ledokSperren());
  await expect(page.locator("#openForm")).toBeVisible();
  await page.fill("#pw", PW);
  await page.click('#openForm button[type="submit"]');
  await expect(page.locator("header.top")).toBeVisible({ timeout: 30000 });
  await page.keyboard.press("Control+l");
  await expect(page.locator("#openForm")).toBeVisible();
});

test("Desktop: Sicherungsordner mit Cloud-Hinweis, verschieben und ältere Sicherungen löschen", async ({ page }) => {
  await page.addInitScript(() => {
    const daten = {};
    window.__s = { aufgeraeumt: 0, sicherungen: 0, verschoben: 0, aufnahmen: null };
    const ort = (x = {}) => ({ ok: true, ordner: "C:\\Users\\l\\AppData\\Roaming\\LeDoK\\Sicherungen", gewaehlt: false, ausgewichen: true, cloud: null, dokumenteCloud: "OneDrive",
      anzahl: 4, aeltestes: "2026-09-01T10:00:00Z", altOrdner: "C:\\Users\\l\\OneDrive\\Dokumente\\LeDoK-Sicherungen", altAnzahl: 3, altCloud: "OneDrive", aufnahmenErlauben: false, ...x });
    window.ledokDesktop = {
      info: async () => ({ shell: "1.1.5", os: "win32", version: "1.1.5", mitgeliefert: "1.1.5", aktualisiert: false, updateKey: null }),
      datenLaden: (k) => daten[k] || null,
      datenSpeichern: async (k, t) => { daten[k] = t; return { ok: true }; },
      datenLoeschen: async (k) => { delete daten[k]; return { ok: true }; },
      sicherung: async () => { window.__s.sicherungen++; return { ok: true, datei: "ledok-sicherung-kopie.lernstand", ordner: "C:\\Sicher" }; },
      sicherungenOeffnen: async () => "",
      updateSuchen: async () => ({ ok: true, gefunden: false }),
      sicherungOrt: async () => ort(window.__s.verschoben ? { altAnzahl: 0, altOrdner: null, anzahl: 7 } : {}),
      sicherungenVerschieben: async () => { window.__s.verschoben++; return { ...ort({ altAnzahl: 0, altOrdner: null, anzahl: 7 }), verschoben: 3 }; },
      sicherungenAufraeumen: async () => { window.__s.aufgeraeumt++; return { ...ort({ altAnzahl: 0, altOrdner: null, anzahl: 1 }), geloescht: 6 }; },
      sicherungOrdnerWaehlen: async () => ort({ ordner: "D:\\Stick", gewaehlt: true, ausgewichen: false }),
      sicherungOrdnerStandard: async () => ort(),
      aufnahmenErlauben: async (an) => { window.__s.aufnahmen = an; return ort({ aufnahmenErlauben: an }); },
    };
  });
  await neueKlasse(page, { demo: false });
  await page.click('[data-act="tab"][data-v="einst"]');
  await page.click('nav.snav [data-v="daten"]');
  const k = page.locator("#sichCard");
  await expect(k).toContainText("AppData");
  await expect(k).toContainText("mit OneDrive abgeglichen");
  await expect(k).toContainText("noch 3 Sicherungen");
  await k.locator('[data-act="sichVerschieben"]').click();
  await expect(k).not.toContainText("noch 3 Sicherungen");
  await expect(k).toContainText("7 Sicherungen");
  await k.locator('[data-act="sichAufraeumen"]').click();
  await page.fill("#msgTipp", "LÖSCHEN");
  await page.click("#msgJa");
  await expect.poll(() => page.evaluate(() => window.__s.aufgeraeumt)).toBe(1);
  expect(await page.evaluate(() => window.__s.sicherungen)).toBeGreaterThan(0);
  await expect(k).toContainText("1 Sicherung,");
  await page.check('input[data-chg="aufnahmen"]');
  await expect.poll(() => page.evaluate(() => window.__s.aufnahmen)).toBe(true);
});

test("Importe werden bereinigt, KI-Überschrift passt zur Klasse, Problembericht ersetzt Namen", async ({ page }) => {
  await neueKlasse(page);
  const r = await page.evaluate(() => {
    const c = S.raster.find((x) => x.ebene === 3 && x.fach === "Deutsch").id, vorher = S.eintraege.length;
    const { kid, neu } = importKindDaten({ kind: { id: "S01", vorname: "Neu", jgst: 2 }, raster: [],
      eintraege: [{ c, d: "2026-11-01", w: 5, q: "b" }, { c, d: "<b>x</b>", w: 5 }, { c, d: "2026-11-02", w: 12 }, { c, d: "2026-11-03", w: 3, q: "<i>" }],
      notizen: [{ text: "gut", ts: "2026-11-01T10:00:00Z" }, { text: "kaputt", ts: "<x>" }], texte: { "S01|2026/27|1": { bericht: "ok" }, "S01|<x>": { bericht: "nein" } } });
    UI.ki.von = ""; UI.ki.bis = ""; UI.expJgst = "alle";
    return { neu: S.eintraege.length - vorher, quelle: S.eintraege.filter((e) => e.k === kid.id).map((e) => e.q), notizen: S.notizen.filter((n) => n.k === kid.id).length,
      texte: Object.keys(S.texte).filter((x) => x.startsWith(kid.id + "|")), ki: buildKI().txt.split("\n").find((z) => z.startsWith("# ")) };
  });
  expect(r.neu).toBe(2);
  expect(r.quelle).toEqual(["b", "b"]);
  expect(r.notizen).toBe(1);
  expect(r.texte).toEqual([expect.stringMatching(/\|2026\/27\|1$/)]);
  expect(r.ki).toContain("kombinierte Klasse, Jahrgangsstufen 1/2");
  const b = await page.evaluate(() => problemBericht("Bei Anna Müller und Ben ging nichts"));
  expect(b).toContain("Bei S01 und S02 ging nichts");
});

test("Datenlage aus dem Index stimmt mit der direkten Zählung überein", async ({ page }) => {
  await neueKlasse(page);
  const diff = await page.evaluate(() => {
    const [von, bis] = hjFenster(), fehler = [];
    for (const k of S.kinder) for (const f of [...FAECHER, "ASV"]) {
      const ids = f === "ASV" ? new Set(ASV_IDS) : new Set(S.raster.filter((r) => r.fach === f && !r.aus).map((r) => r.id));
      const es = S.eintraege.filter((e) => e.k === k.id && ids.has(e.c) && e.d >= von && e.d <= bis);
      const d = datenlage(k.id, f);
      if (d.n !== es.length || d.themen !== new Set(es.map((e) => e.c)).size || d.last !== es.reduce((m, e) => (e.d > m ? e.d : m), "")) fehler.push(k.id + f);
    }
    return fehler;
  });
  expect(diff).toEqual([]);
});

test("Container: Rundenzahl der Schlüsselableitung wird aus der Datei gelesen", async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(async () => {
    const salt = rnd(16), obj = await versiegeln("x", { a: 1 }, { pwKey: await deriveKey("geheim123", salt, 100000), salt, sk: null });
    obj.kdf = "PBKDF2-SHA256-100000";
    const ok = (await entsiegeln(obj, { pw: "geheim123" })).data.a;
    let falsch = null; obj.kdf = "PBKDF2-SHA256-250000"; try { await entsiegeln(obj, { pw: "geheim123" }); } catch (e) { falsch = e.message; }
    return { ok, falsch, runden: [kdfRunden("PBKDF2-SHA256-600000"), kdfRunden(undefined), kdfRunden("murks")] };
  });
  expect(r).toEqual({ ok: 1, falsch: "pw", runden: [600000, 250000, 250000] });
});
