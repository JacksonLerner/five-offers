import { describe, expect, it } from "vitest";
import { _internal, getChallengeById, getChallengeForDate } from "./challenges";

describe("getChallengeForDate", () => {
  it("is deterministic for the same calendar date regardless of time of day", () => {
    // Both times fall within Aug 10 in America/New_York (EDT, UTC-4).
    const a = getChallengeForDate(new Date("2026-08-10T09:00:00Z"));
    const b = getChallengeForDate(new Date("2026-08-10T23:00:00Z"));
    expect(a.id).toBe(b.id);
  });

  it("cycles through every template as the date advances", () => {
    const seen = new Set<string>();
    const start = Date.parse("2026-08-01T12:00:00Z");
    for (let i = 0; i < _internal.CHALLENGE_TEMPLATES.length; i++) {
      seen.add(getChallengeForDate(new Date(start + i * 86400000)).slug);
    }
    expect(seen.size).toBe(_internal.CHALLENGE_TEMPLATES.length);
  });

  it("increments challengeNumber by one per day", () => {
    const day1 = getChallengeForDate(new Date("2026-08-10T12:00:00Z"));
    const day2 = getChallengeForDate(new Date("2026-08-11T12:00:00Z"));
    expect(day2.challengeNumber).toBe(day1.challengeNumber + 1);
  });

  it("keeps every template's floor strictly below asking price", () => {
    for (const template of _internal.CHALLENGE_TEMPLATES) {
      expect(template.floorPrice).toBeLessThan(template.askingPrice);
      expect(template.floorPrice).toBeGreaterThan(0);
    }
  });

  it("round-trips through getChallengeById", () => {
    const today = getChallengeForDate(new Date("2026-08-15T12:00:00Z"));
    const lookedUp = getChallengeById(today.id);
    expect(lookedUp?.slug).toBe(today.slug);
    expect(lookedUp?.playDate).toBe(today.playDate);
    expect(lookedUp?.askingPrice).toBe(today.askingPrice);
  });

  it("returns null for an unknown challenge id", () => {
    expect(getChallengeById("2026-08-15-not-a-real-slug")).toBeNull();
  });
});
