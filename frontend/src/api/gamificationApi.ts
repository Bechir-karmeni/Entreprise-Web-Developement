import { authedRequest } from "./authedRequest";
import type { GamificationOverview } from "../types/gamification";

export const gamificationApi = {
  /** Level, XP, streak, weekly challenges and badges. Badges earned by this call come back in newlyEarned. */
  overview: () => authedRequest<GamificationOverview>("/gamification"),
};
