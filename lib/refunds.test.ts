import { describe, expect, it } from "vitest";
import { isFullRefund } from "./refunds";

describe("isFullRefund", () => {
  it("closes the account only when everything was refunded", () => {
    expect(isFullRefund({ refunded: true })).toBe(true);
    expect(isFullRefund({ refunded: false, amount: 1200, amount_refunded: 1200 })).toBe(true);
    expect(isFullRefund({ refunded: false, amount: 1200, amount_refunded: 600 })).toBe(false);
    expect(isFullRefund({})).toBe(false);
  });
});
