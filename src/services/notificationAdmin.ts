import { findById, setActive, setRemoved } from "@/repos/definitionRepo";
import { DomainRuleError, NotFoundError } from "@/services/errors";

// Arming/disarming controls whether the send pipelines create NEW instances.
// Not allowed for csv: it's a one-time send, committed at upload (per spec,
// "active is editable: NO").
export async function setNotificationActive(
  id: number,
  active: boolean,
): Promise<void> {
  const def = await findById(id);
  if (!def) throw new NotFoundError("notification", id);
  if (def.type === "csv") {
    throw new DomainRuleError("active is not editable for csv notifications");
  }
  await setActive(id, active);
}

// Removing hides the notification from every feed, including accounts that
// already saw it. One flag on the definition does it for everyone.
export async function removeNotification(id: number): Promise<void> {
  const def = await findById(id);
  if (!def) throw new NotFoundError("notification", id);
  await setRemoved(id, true);
}
