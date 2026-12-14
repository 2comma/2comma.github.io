import test from "node:test";
import assert from "node:assert/strict";
import { AVATARS, AVATAR_NAMES, LEGACY_AVATARS, avatarId, avatarSvg } from "../js/icons.js";
import { normalize, exportText, importText, createProfile, emptyState } from "../js/store.js";

test("the picker offers the 12 zodiac animals in order, each with its name", () => {
  assert.deepEqual(AVATARS, ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"]);
  for (const id of AVATARS) {
    assert.equal(AVATAR_NAMES[id], id[0].toUpperCase() + id.slice(1));
    assert.match(avatarSvg(id), new RegExp('aria-label="' + AVATAR_NAMES[id] + '"'));
  }
});

test("every old avatar id maps to a zodiac animal", () => {
  const expect = { fox: "dog", owl: "rooster", panda: "pig", frog: "snake", cat: "tiger", fish: "dragon", bee: "monkey", turtle: "goat" };
  assert.deepEqual(LEGACY_AVATARS, expect);
  for (const [old, now] of Object.entries(expect)) assert.equal(avatarId(old), now);
  for (const id of AVATARS) assert.equal(avatarId(id), id);
  assert.equal(avatarId("constructor"), "rat");
  assert.equal(avatarId(undefined), "rat");
});

test("saved profiles with old avatars still load, mapped to the new animals", () => {
  const profiles = {};
  Object.keys(LEGACY_AVATARS).forEach((old, i) => { profiles["p" + i] = { id: "p" + i, name: "Kid " + i, avatar: old, courses: {} }; });
  const state = normalize({ version: 1, activeId: "p0", profiles });
  assert.equal(state.activeId, "p0");
  Object.keys(LEGACY_AVATARS).forEach((old, i) => assert.equal(state.profiles["p" + i].avatar, LEGACY_AVATARS[old]));
  const z = normalize({ version: 1, activeId: "pz", profiles: { pz: { id: "pz", name: "Zod", avatar: "dragon", courses: {} } } });
  assert.equal(z.profiles.pz.avatar, "dragon");
  const round = importText(exportText(state));
  assert.equal(round.profiles.p0.avatar, "dog");
  assert.equal(createProfile(emptyState(), { name: "New", avatar: "owl" }).profiles && Object.values(createProfile(emptyState(), { name: "New", avatar: "owl" }).profiles)[0].avatar, "rooster");
});
