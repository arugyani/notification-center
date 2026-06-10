import { createApp } from "@/http/app";
import { config } from "@/config";

createApp().listen(config.port, () =>
  console.log(`Listening on :${config.port}`),
);
