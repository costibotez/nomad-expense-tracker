import { describe, expect, it } from "vitest";
import { depositDue, keptOfDeposit } from "./deposits";

describe("keptOfDeposit", () => {
  it("counts all of it while nothing came back", () => {
    expect(keptOfDeposit(3000, 0, 37.5)).toEqual({ amount: 3000, amountHome: 80 });
  });
  it("counts nothing once it came back in full", () => {
    expect(keptOfDeposit(3000, 3000, 37.5)).toEqual({ amount: 0, amountHome: 0 });
  });
  it("counts only the part that was kept", () => {
    expect(keptOfDeposit(100.1, 70.05, 1)).toEqual({ amount: 30.05, amountHome: 30.05 });
  });
});

describe("depositDue", () => {
  it("flags a deposit on the day it is due and after it", () => {
    expect(depositDue("2027-01-10", "2027-01-10")).toEqual({ text: "Due back today", urgent: true });
    expect(depositDue("2027-01-09", "2027-01-10").urgent).toBe(true);
  });
  it("does not flag one that is due later or has no date", () => {
    expect(depositDue("2027-01-11", "2027-01-10")).toEqual({ text: "Due back 11 Jan · in 1 day", urgent: false });
    expect(depositDue(null, "2027-01-10").urgent).toBe(false);
  });
});
