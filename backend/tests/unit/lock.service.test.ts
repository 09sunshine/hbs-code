import { describe, it, expect } from "vitest";
import { LockService } from "../../src/services/lock.service.js";

describe("LockService Distributed Locking", () => {
  it("should acquire and release a resource lock", async () => {
    const resource = "test:booth:A-01";
    const token = await LockService.acquireLock(resource, 5);

    expect(token).toBeDefined();
    expect(typeof token).toBe("string");

    const released = await LockService.releaseLock(resource, token!);
    expect(released).toBe(true);
  });

  it("should execute code within withLock safely", async () => {
    let executed = false;
    const result = await LockService.withLock("test:action:1", 5, async () => {
      executed = true;
      return "SUCCESS_DATA";
    });

    expect(executed).toBe(true);
    expect(result).toBe("SUCCESS_DATA");
  });
});

