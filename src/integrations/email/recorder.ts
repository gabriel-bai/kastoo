import { emailDeliveries } from "../../db/schema";
import type { Db } from "../../db/types";
import type { DeliveryRecorder } from "./sender";

export const dbDeliveryRecorder = (db: Db): DeliveryRecorder => ({
  async record(entry) {
    await db.insert(emailDeliveries).values(entry);
  },
});
