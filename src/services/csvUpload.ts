import { CSV_DEDUP_KEY } from "@/domain/dedupKey";
import { createDefinition } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

export interface CsvUploadInput {
  headline: string;
  subheadline?: string;
  iconUrl?: string;
  link?: string;
  sendDate: Date;
  accountIds: number[];
}

// A csv notification is fully decided at upload: create the definition, then
// one instance per account id, dated to go live at sendDate. The feed reveals
// them when that date passes — no send job needed. Duplicate ids in the file
// collapse against the "once" dedup key instead of needing parse-time checks.
export async function createCsvNotification(input: CsvUploadInput) {
  const id = await createDefinition({
    type: "csv",
    headline: input.headline,
    subheadline: input.subheadline,
    iconUrl: input.iconUrl,
    link: input.link,
    sendDate: input.sendDate,
  });

  const recipients = await insertIgnoringDuplicates(
    input.accountIds.map((accountId) => ({
      definitionId: id,
      accountId,
      wentLiveAt: input.sendDate,
      dedupKey: CSV_DEDUP_KEY,
    })),
  );

  return { id, recipients };
}
