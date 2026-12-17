import { authedRequest } from "./authedRequest";

export interface FriendRequestItem {
  id: string;
  firstName: string;
  email: string;
}

export interface LeaderboardEntry {
  friendshipId: string | null;
  firstName: string;
  you: boolean;
  weekXp: number;
  streak: number;
  level: number;
  levelName: string;
  /** The friend's avatar ("skin=2;hair=5;..."), or null when they have not built one. */
  avatar: string | null;
}

export interface FriendsOverview {
  incoming: FriendRequestItem[];
  leaderboard: LeaderboardEntry[];
}

export interface HouseholdMember {
  userId: string;
  firstName: string;
  owner: boolean;
  you: boolean;
  avatar: string | null;
}

export interface Household {
  name: string;
  inviteCode: string;
  owner: boolean;
  members: HouseholdMember[];
}

export const friendsApi = {
  overview: () => authedRequest<FriendsOverview>("/friends"),
  /** The server answers the same whether or not the address has an account. */
  request: (email: string) => authedRequest<void>("/friends", { method: "POST", body: { email } }),
  accept: (id: string) => authedRequest<void>(`/friends/${id}/accept`, { method: "POST" }),
  remove: (id: string) => authedRequest<void>(`/friends/${id}`, { method: "DELETE" }),
};

export const householdApi = {
  /** Undefined when the user is not in a household. */
  get: () => authedRequest<Household | undefined>("/household"),
  create: (name: string) => authedRequest<Household>("/household", { method: "POST", body: { name } }),
  join: (code: string) => authedRequest<Household>("/household/join", { method: "POST", body: { code } }),
  leave: () => authedRequest<void>("/household/leave", { method: "POST" }),
  newCode: () => authedRequest<Household>("/household/code", { method: "POST" }),
  removeMember: (userId: string) => authedRequest<Household>(`/household/members/${userId}`, { method: "DELETE" }),
};
