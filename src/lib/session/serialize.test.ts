import { describe, expect, it } from "vitest";
import { sign, verify } from "./serialize";

describe("sign/verify", () => {
  it("round-trips arbitrary JSON-safe data", () => {
    const data = { a: 1, b: "two", c: [1, 2, 3], d: null };
    const token = sign(data);
    expect(verify(token)).toEqual(data);
  });

  it("rejects a tampered payload", () => {
    const token = sign({ price: 10 });
    const [payload, sig] = token.split(".");
    const tamperedPayload = Buffer.from(JSON.stringify({ price: 999999 })).toString("base64url");
    expect(verify(`${tamperedPayload}.${sig}`)).toBeNull();
  });

  it("rejects a tampered signature", () => {
    const token = sign({ price: 10 });
    const [payload] = token.split(".");
    expect(verify(`${payload}.not-a-real-signature`)).toBeNull();
  });

  it("rejects garbage input", () => {
    expect(verify("not-a-valid-token")).toBeNull();
    expect(verify("")).toBeNull();
  });

  it("rejects a token signed with a different payload entirely", () => {
    const tokenA = sign({ price: 10 });
    const tokenB = sign({ price: 20 });
    const [, sigB] = tokenB.split(".");
    const [payloadA] = tokenA.split(".");
    expect(verify(`${payloadA}.${sigB}`)).toBeNull();
  });
});
