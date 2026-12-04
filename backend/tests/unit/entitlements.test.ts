import { describe, it, expect } from "vitest";
import { EntitlementsService } from "../../src/services/entitlements.service.js";

describe("Entitlements & Multi-Role Access Engine Tests", () => {
  it("should grant and check user entitlements in memory / db fallback", async () => {
    // Use real seeded user
    const testUserId = "usr_admin_piterson";
    const testEntitlement = `VIP_LOUNGE_${Date.now()}`;

    // Initially user should not have this specific unique entitlement
    const hasBefore = await EntitlementsService.hasEntitlement(testUserId, testEntitlement);
    expect(hasBefore).toBe(false);

    // Grant entitlement
    const granted = await EntitlementsService.grantEntitlement({
      userId: testUserId,
      entitlementType: testEntitlement,
      referenceId: `ORDER-VIP-${Date.now()}`,
      expiresAt: new Date(Date.now() + 86400000), // 1 day
    });

    expect(granted).toBeDefined();
    expect(granted.entitlementType).toBe(testEntitlement);

    // Now user should have entitlement
    const hasAfter = await EntitlementsService.hasEntitlement(testUserId, testEntitlement);
    expect(hasAfter).toBe(true);

    // Retrieve full entitlement list
    const list = await EntitlementsService.getUserEntitlements(testUserId);
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.some((e: any) => e.entitlementType === testEntitlement)).toBe(true);
  });
});
