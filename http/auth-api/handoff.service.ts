import { AppHttpService } from "..";

export type WebHandoffDAO = {
  code: string;
  expires_in: number;
};

/** Short timeout: handoff is best-effort and must never delay opening the web page. */
const HANDOFF_TIMEOUT_MS = 3000;

// Mints a one-time code that signs the user in on the web app (never a JWT in a URL).
class WebHandoffService extends AppHttpService {
  constructor() {
    super({ baseURL: "/accounts/auth" });
  }

  async createHandoff(next: string) {
    return await this.SendRequest<WebHandoffDAO, { next: string }>({
      method: "post",
      path: "/handoff",
      body: { next },
      timeout: HANDOFF_TIMEOUT_MS,
    });
  }
}

export default new WebHandoffService();
