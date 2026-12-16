// @vitest-environment jsdom
import { expect, it } from "vitest";
import { invitation, inviteURL, copy } from "../src/room";
for (const lang of ["pt-BR", "en", "es", "fr"] as const)
  it("invitation preserves " + lang, () => {
    history.replaceState(null, "", "/Stack-Arena/?debug=1#old");
    const link = inviteURL("ABCD123456", lang);
    expect(link).toBe(
      location.origin + "/Stack-Arena/?room=ABCD123456&lang=" + lang,
    );
    history.replaceState(null, "", link);
    expect(invitation()).toBe("ABCD123456");
    expect(copy[lang]).toHaveLength(17);
    expect(copy[lang].every(Boolean)).toBe(true);
  });
it("rejects malformed invitations", () => {
  history.replaceState(null, "", "/Stack-Arena/?room=bad");
  expect(invitation()).toBe("");
});
