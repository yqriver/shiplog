import { describe, expect, it } from "vitest";
import {
  fourPxAdapter,
  yanwenAdapter,
  cainiaoAdapter,
  getCarrierAdapter,
} from "./adapters";
import { ValidationError } from "@/lib/errors";

describe("getCarrierAdapter", () => {
  it("returns adapters for supported carriers", () => {
    expect(getCarrierAdapter("4PX").carrier).toBe("4PX");
    expect(getCarrierAdapter("Yanwen").carrier).toBe("Yanwen");
    expect(getCarrierAdapter("Cainiao").carrier).toBe("Cainiao");
  });

  it("throws for unsupported carriers", () => {
    expect(() => getCarrierAdapter("DHL")).toThrow(ValidationError);
  });
});

describe("4PX adapter", () => {
  it("normalizes a representative payload", () => {
    const raw = [
      {
        trackingEventId: "evt-1",
        statusCode: "PU",
        statusDescription: "Picked up",
        location: { country: "CN", city: "Shenzhen" },
        occurredAt: "2026-07-01T08:00:00Z",
      },
      {
        statusCode: "DO",
        description: "Departed origin facility",
        location: { location: "Hong Kong" },
        eventTime: "2026-07-02T10:00:00Z",
      },
    ];

    const events = fourPxAdapter.normalize(raw);

    expect(events).toHaveLength(2);
    expect(events[0]).toEqual({
      rawEventId: "evt-1",
      statusCode: "PU",
      statusDescription: "Picked up",
      location: "CN, Shenzhen",
      occurredAt: new Date("2026-07-01T08:00:00Z"),
    });
    expect(events[1].statusDescription).toBe("Departed origin facility");
    expect(events[1].location).toBe("Hong Kong");
  });

  it("throws when payload is not an array", () => {
    expect(() => fourPxAdapter.normalize({})).toThrow(ValidationError);
  });
});

describe("Yanwen adapter", () => {
  it("normalizes a representative payload", () => {
    const raw = [
      {
        eventId: "yw-1",
        status: "IN_TRANSIT",
        details: "Arrived at sorting center",
        location: { country: "CN", city: "Shanghai" },
        date: "2026-07-03T06:30:00Z",
      },
    ];

    const events = yanwenAdapter.normalize(raw);

    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      rawEventId: "yw-1",
      statusCode: "IN_TRANSIT",
      statusDescription: "Arrived at sorting center",
      location: "CN, Shanghai",
      occurredAt: new Date("2026-07-03T06:30:00Z"),
    });
  });

  it("throws when an event is not an object", () => {
    expect(() => yanwenAdapter.normalize(["bad"])).toThrow(ValidationError);
  });
});

describe("Cainiao adapter", () => {
  it("normalizes a representative JSON string payload", () => {
    const raw = JSON.stringify([
      {
        eventId: "cn-1",
        statusCode: "CONSIGN",
        statusDescription: "Consignment created",
        location: { country: "CN", city: "Hangzhou" },
        time: "2026-07-04T09:00:00Z",
      },
    ]);

    const events = cainiaoAdapter.normalize(raw);

    expect(events).toHaveLength(1);
    expect(events[0].rawEventId).toBe("cn-1");
    expect(events[0].statusCode).toBe("CONSIGN");
    expect(events[0].location).toBe("CN, Hangzhou");
  });

  it("normalizes an array payload", () => {
    const events = cainiaoAdapter.normalize([
      {
        status: "SIGNED",
        description: "Signed for delivery",
        location: { city: "Los Angeles" },
        occurredAt: "2026-07-05T12:00:00Z",
      },
    ]);

    expect(events[0].statusCode).toBe("SIGNED");
    expect(events[0].statusDescription).toBe("Signed for delivery");
  });
});
