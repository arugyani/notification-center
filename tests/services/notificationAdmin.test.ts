import {
  removeNotification,
  setNotificationActive,
} from "@/services/notificationAdmin";
import { findById, setActive, setRemoved } from "@/repos/definitionRepo";
import { DomainRuleError, NotFoundError } from "@/services/errors";

vi.mock("@/repos/definitionRepo", () => ({
  findById: vi.fn().mockResolvedValue(null),
  setActive: vi.fn(),
  setRemoved: vi.fn(),
}));

describe("setNotificationActive", () => {
  it("arms a filter or event notification", async () => {
    vi.mocked(findById).mockResolvedValueOnce({
      id: 1,
      type: "filter",
      active: false,
      removed: false,
    });

    await setNotificationActive(1, true);

    expect(vi.mocked(setActive)).toHaveBeenCalledWith(1, true);
  });

  it("refuses to change active on a csv notification", async () => {
    vi.mocked(findById).mockResolvedValueOnce({
      id: 4,
      type: "csv",
      active: true,
      removed: false,
    });

    await expect(setNotificationActive(4, false)).rejects.toThrow(
      DomainRuleError,
    );
    expect(vi.mocked(setActive)).not.toHaveBeenCalled();
  });

  it("404s on an unknown id", async () => {
    await expect(setNotificationActive(999, true)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe("removeNotification", () => {
  it("flags the definition as removed", async () => {
    vi.mocked(findById).mockResolvedValueOnce({
      id: 2,
      type: "filter",
      active: true,
      removed: false,
    });

    await removeNotification(2);

    expect(vi.mocked(setRemoved)).toHaveBeenCalledWith(2, true);
  });

  it("404s on an unknown id", async () => {
    await expect(removeNotification(999)).rejects.toThrow(NotFoundError);
  });
});
