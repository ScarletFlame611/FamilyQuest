import { getSession, setSession } from "../session/session";
import { request, requestFile } from "./client";
import type {
  AcceptInvite,
  Balance,
  ChildCreate,
  ChildEventType,
  ChildSession,
  ConfirmAll,
  Entry,
  Family,
  FamilyExport,
  Goal,
  GoalCreate,
  InviteInfo,
  InviteLink,
  Me,
  Member,
  MemberBalance,
  NewPassword,
  PastGoal,
  PasswordResetRequest,
  Purchase,
  ResetLink,
  RewardAdmin,
  RewardCreate,
  RewardOffer,
  RewardUpdate,
  Revoke,
  SessionEvents,
  Task,
  TaskCreate,
  Tokens,
} from "./types";

function adultSession(tokens: Tokens) {
  setSession({ role: "adult", accessToken: tokens.access_token, refreshToken: tokens.refresh_token });
}

export const api = {
  async login(email: string, password: string) {
    adultSession(
      await request<Tokens>("POST", "/api/auth/login", {
        body: { email, password },
        auth: false,
        keep401: true,
      }),
    );
  },

  async logout() {
    const session = getSession();
    setSession(null);
    if (session) {
      await request<void>("POST", "/api/auth/logout", {
        body: { refresh_token: session.refreshToken },
        auth: false,
      }).catch(() => undefined);
    }
  },

  invite: (token: string) =>
    request<InviteInfo>("GET", `/api/auth/invites/${encodeURIComponent(token)}`, { auth: false }),

  async acceptInvite(token: string, body: AcceptInvite) {
    adultSession(
      await request<Tokens>("POST", `/api/auth/invites/${encodeURIComponent(token)}/accept`, {
        body,
        auth: false,
      }),
    );
  },

  requestPasswordReset: (body: PasswordResetRequest) =>
    request<void>("POST", "/api/auth/password-reset", { body, auth: false }),

  resetLink: (token: string) =>
    request<ResetLink>("GET", `/api/auth/password-reset/${encodeURIComponent(token)}`, {
      auth: false,
    }),

  resetPassword: (token: string, body: NewPassword) =>
    request<void>("POST", `/api/auth/password-reset/${encodeURIComponent(token)}`, {
      body,
      auth: false,
    }),

  createInvite: () => request<InviteLink>("POST", "/api/family/invites"),

  me: () => request<Me>("GET", "/api/me"),
  family: () => request<Family>("GET", "/api/family"),
  addChild: (body: ChildCreate) => request<Member>("POST", "/api/family/children", { body }),
  setPin: (currentPassword: string, pin: string) =>
    request<void>("PUT", "/api/family/pin", { body: { current_password: currentPassword, pin } }),

  async startChildMode(childId: string) {
    const adult = getSession();
    const tokens = await request<Tokens>("POST", "/api/child-mode/start", {
      body: { child_id: childId, adult_refresh_token: adult?.refreshToken },
    });
    setSession({ role: "child", accessToken: tokens.access_token, refreshToken: tokens.refresh_token });
  },

  async exitChildMode(pin: string) {
    adultSession(await request<Tokens>("POST", "/api/child-mode/exit", { body: { pin }, keep401: true }));
  },

  async exitChildModeWithPassword(password: string) {
    adultSession(
      await request<Tokens>("POST", "/api/child-mode/exit-with-password", {
        body: { password },
        keep401: true,
      }),
    );
  },

  myTasks: () => request<Task[]>("GET", "/api/tasks/my"),
  board: () => request<Task[]>("GET", "/api/tasks/board"),
  familyTasks: () => request<Task[]>("GET", "/api/tasks/family"),
  pendingTasks: () => request<Task[]>("GET", "/api/tasks/pending"),
  task: (id: string) => request<Task>("GET", `/api/tasks/${id}`),
  createTask: (key: string, body: TaskCreate) =>
    request<Task>("POST", "/api/tasks", { body, idempotencyKey: key }),
  take: (key: string, id: string) =>
    request<Task>("POST", `/api/tasks/${id}/take`, { idempotencyKey: key }),
  mark: (key: string, id: string) =>
    request<Task>("POST", `/api/tasks/${id}/mark`, { idempotencyKey: key }),
  confirm: (key: string, id: string) =>
    request<Task>("POST", `/api/tasks/${id}/confirm`, { idempotencyKey: key }),
  reject: (key: string, id: string, reason: string) =>
    request<Task>("POST", `/api/tasks/${id}/reject`, { body: { reason }, idempotencyKey: key }),
  revoke: (key: string, id: string, reason: string) =>
    request<Revoke>("POST", `/api/tasks/${id}/revoke`, { body: { reason }, idempotencyKey: key }),
  confirmAll: (key: string, taskIds: string[]) =>
    request<ConfirmAll>("POST", "/api/tasks/confirm-all", {
      body: { task_ids: taskIds },
      idempotencyKey: key,
    }),

  balance: () => request<Balance>("GET", "/api/balance"),
  balances: () => request<MemberBalance[]>("GET", "/api/balances"),
  writeOff: (key: string, memberId: string, reason: string) =>
    request<Balance>("POST", `/api/members/${memberId}/write-off`, {
      body: { reason },
      idempotencyKey: key,
    }),
  ledger: () => request<Entry[]>("GET", "/api/ledger"),
  memberLedger: (memberId: string) => request<Entry[]>("GET", `/api/members/${memberId}/ledger`),
  memberLedgerCsv: (memberId: string) => requestFile(`/api/members/${memberId}/ledger.csv`),

  rewards: () => request<RewardOffer[]>("GET", "/api/rewards"),
  manageRewards: () => request<RewardAdmin[]>("GET", "/api/rewards/manage"),
  createReward: (key: string, body: RewardCreate) =>
    request<RewardAdmin>("POST", "/api/rewards", { body, idempotencyKey: key }),
  updateReward: (key: string, id: string, body: RewardUpdate) =>
    request<RewardAdmin>("PATCH", `/api/rewards/${id}`, { body, idempotencyKey: key }),
  buy: (key: string, id: string) =>
    request<Purchase>("POST", `/api/rewards/${id}/buy`, { idempotencyKey: key }),
  pendingPurchases: () => request<Purchase[]>("GET", "/api/purchases/pending"),
  give: (key: string, id: string) =>
    request<Purchase>("POST", `/api/purchases/${id}/give`, { idempotencyKey: key }),
  cancelPurchase: (key: string, id: string, reason: string) =>
    request<Purchase>("POST", `/api/purchases/${id}/cancel`, {
      body: { reason },
      idempotencyKey: key,
    }),

  goal: () => request<Goal>("GET", "/api/goal"),
  pastGoals: () => request<PastGoal[]>("GET", "/api/goals/past"),
  createGoal: (key: string, body: GoalCreate) =>
    request<Goal>("POST", "/api/goal", { body, idempotencyKey: key }),

  sendChildEvents: (events: { type: ChildEventType; detail: string | null; ago_ms: number }[]) =>
    request<void>("POST", "/api/child-mode/events", { body: { events } }),
  childSessions: () => request<ChildSession[]>("GET", "/api/child-mode/sessions"),
  sessionEvents: (id: string) =>
    request<SessionEvents>("GET", `/api/child-mode/sessions/${id}/events`),
  sessionEventsCsv: (id: string) => requestFile(`/api/child-mode/sessions/${id}/events.csv`),

  familyExports: () => request<FamilyExport[]>("GET", "/api/family/exports"),
  requestFamilyExport: (key: string) =>
    request<FamilyExport>("POST", "/api/family/exports", { idempotencyKey: key }),
  familyExportFile: (id: string) => requestFile(`/api/family/exports/${id}/file`),
};
