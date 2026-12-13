import type {
  Member,
  Session,
  SessionDetail,
  Cost,
  Payment,
  StatsResponse,
  UserProfile,
  ProfileUpdateInput,
  PlayGroup,
  GroupInvite,
  GroupMember,
  GroupSearchResult,
  GroupInviteLink,
  JoinLinkPreview,
  ReceiptParseResult,
  AiUsageStatus,
  UnpaidSessionItem,
  ChatMessage,
  SendChatMessageResponse,
  GroupPaymentSettings,
  GroupDebtReminder,
  GroupBotAgent,
  DebtReminderCycle,
  PotPayback,
  TimoPotCheckResult,
  McpToken,
  McpTokenCreated,
} from "@/types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && options?.body instanceof FormData;
  const headers = isFormData ? options?.headers : { "Content-Type": "application/json", ...options?.headers };
  const res = await fetch(url, {
    credentials: "include",
    headers,
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    // [debug] bật lại để soi full body khi API trả lỗi:
    // console.error("[api] error response", url, res.status, err);
    throw new Error((err as any).error ?? res.statusText);
  }
  return res.json();
}

export const api = {
  // Members
  getMembers: (groupId?: string) =>
    request<Member[]>(groupId ? `/api/members?groupId=${encodeURIComponent(groupId)}` : "/api/members"),
  createMember: (data: Partial<Member>) =>
    request<Member>("/api/members", { method: "POST", body: JSON.stringify(data) }),
  updateMember: (id: string, data: Partial<Member> & { refMemberId?: string; avatarColor?: string; isActive?: boolean }) =>
    request<Member>(`/api/members/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteMember: (id: string) =>
    request<{ success: boolean }>(`/api/members/${id}`, { method: "DELETE" }),

  // Sessions
  getSessions: (groupId?: string) => request<Session[]>(groupId ? `/api/sessions?groupId=${encodeURIComponent(groupId)}` : "/api/sessions"),
  getJoinedSessions: (groupId?: string) =>
    request<Session[]>(groupId
      ? `/api/sessions?joined=true&groupId=${encodeURIComponent(groupId)}`
      : "/api/sessions?joined=true"),
  createSession: (data: Partial<Session> & { groupId?: string; startTime?: string }) =>
    request<Session>("/api/sessions", { method: "POST", body: JSON.stringify(data) }),
  getSession: (id: string) => request<SessionDetail>(`/api/sessions/${id}`),
  updateSession: (id: string, data: Partial<Session>) =>
    request<Session>(`/api/sessions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteSession: (id: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}`, { method: "DELETE" }),
  joinSession: (id: string) =>
    request<{ success: boolean; memberId: string }>(`/api/sessions/${id}/join`, { method: "POST" }),
  leaveSession: (id: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}/join`, { method: "DELETE" }),
  transferSession: (id: string, memberId: string) =>
    request<Session>(`/api/sessions/${id}/transfer`, { method: "POST", body: JSON.stringify({ memberId }) }),
  addSessionManager: (id: string, memberId: string) =>
    request<Session>(`/api/sessions/${id}/managers`, { method: "POST", body: JSON.stringify({ memberId }) }),
  removeSessionManager: (id: string, memberId: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}/managers/${memberId}`, { method: "DELETE" }),

  // Session members & costs
  addSessionMember: (id: string, memberId: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}/members/${memberId}`, { method: "PUT" }),
  addWalkin: (id: string, data: { name?: string; refMemberId: string }) =>
    request<Member>(`/api/sessions/${id}/walkins`, { method: "POST", body: JSON.stringify(data) }),
  removeSessionMember: (id: string, memberId: string) =>
    request<{ success: boolean }>(`/api/sessions/${id}/members/${memberId}`, { method: "DELETE" }),
  addCost: (sessionId: string, data: Partial<Cost>) =>
    request<Cost>(`/api/sessions/${sessionId}/costs`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCost: (sessionId: string, costId: string, data: Partial<Cost>) =>
    request<Cost>(`/api/sessions/${sessionId}/costs/${costId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteCost: (sessionId: string, costId: string) =>
    request<{ success: boolean }>(`/api/sessions/${sessionId}/costs/${costId}`, { method: "DELETE" }),
  recalculate: (sessionId: string) =>
    request<Payment[]>(`/api/sessions/${sessionId}/recalculate`, { method: "POST" }),
  getReceiptAiUsage: (sessionId: string) =>
    request<AiUsageStatus>(`/api/sessions/${sessionId}/receipt/usage`),
  parseReceipt: (sessionId: string, data: FormData) =>
    request<ReceiptParseResult>(`/api/sessions/${sessionId}/receipt/parse`, { method: "POST", body: data }),

  // Payments
  togglePayment: (id: string) =>
    request<Payment>(`/api/payments/${id}/toggle`, { method: "POST" }),

  // Hũ hoàn lại tiền cho người ứng chi phí
  getPotPaybacks: (sessionId: string) =>
    request<PotPayback[]>(`/api/pot-paybacks/${sessionId}`),
  markPotPaybackTransferred: (sessionId: string, memberId: string) =>
    request<{ success: boolean; items: PotPayback[] }>(
      `/api/pot-paybacks/${sessionId}/${memberId}/transfer`,
      { method: "POST" }
    ),
  confirmPotPaybackReceived: (sessionId: string, memberId: string) =>
    request<{ success: boolean; items: PotPayback[] }>(
      `/api/pot-paybacks/${sessionId}/${memberId}/confirm`,
      { method: "POST" }
    ),
  undoPotPayback: (sessionId: string, memberId: string) =>
    request<{ success: boolean; items: PotPayback[] }>(
      `/api/pot-paybacks/${sessionId}/${memberId}`,
      { method: "DELETE" }
    ),

  // Stats
  getStats: (groupId?: string) =>
    request<StatsResponse>(groupId ? `/api/stats?groupId=${encodeURIComponent(groupId)}` : "/api/stats"),
  getUnpaidSessions: (groupId?: string) =>
    request<{ sessions: UnpaidSessionItem[] }>(
      groupId ? `/api/stats/unpaid-sessions?groupId=${encodeURIComponent(groupId)}` : "/api/stats/unpaid-sessions"
    ),

  // Chat
  getChatMessages: (groupId: string, limit = 80) =>
    request<ChatMessage[]>(`/api/chat/${encodeURIComponent(groupId)}/messages?limit=${limit}`),
  sendChatMessage: (groupId: string, body: string) =>
    request<SendChatMessageResponse | ChatMessage>(`/api/chat/${encodeURIComponent(groupId)}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }).then((response) => ("messages" in response ? response : { messages: [response] })),

  // Groups
  getGroups: () => request<PlayGroup[]>("/api/groups"),
  createGroup: (data: { name: string; description?: string }) =>
    request<PlayGroup>("/api/groups", { method: "POST", body: JSON.stringify(data) }),
  updateGroup: (id: string, data: { name: string; description?: string }) =>
    request<PlayGroup>(`/api/groups/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteGroup: (id: string) =>
    request<{ success: boolean }>(`/api/groups/${id}`, { method: "DELETE" }),
  getGroupMembers: (id: string) => request<GroupMember[]>(`/api/groups/${id}/members`),
  getGroupInvites: (id: string) => request<GroupInvite[]>(`/api/groups/${id}/invites`),
  getReceivedGroupInvites: () => request<GroupInvite[]>("/api/groups/invites/received"),
  searchGroupUsers: (id: string, q: string) =>
    request<GroupSearchResult[]>(`/api/groups/${id}/search-users?q=${encodeURIComponent(q)}`),
  inviteGroupMember: (id: string, data: { userId: string; role?: "admin" | "member" }) =>
    request<GroupInvite>(`/api/groups/${id}/invites`, { method: "POST", body: JSON.stringify(data) }),
  acceptGroupInvite: (inviteId: string) =>
    request<{ success: boolean; groupId: string }>(`/api/groups/invites/${inviteId}/accept`, { method: "POST" }),
  declineGroupInvite: (inviteId: string) =>
    request<{ success: boolean; groupId: string }>(`/api/groups/invites/${inviteId}/decline`, { method: "POST" }),
  cancelGroupInvite: (id: string, inviteId: string) =>
    request<{ success: boolean }>(`/api/groups/${id}/invites/${inviteId}`, { method: "DELETE" }),
  removeGroupMember: (id: string, userId: string) =>
    request<{ success: boolean }>(`/api/groups/${id}/members/${userId}`, { method: "DELETE" }),

  // Invite links
  createInviteLink: (groupId: string) =>
    request<GroupInviteLink>(`/api/groups/${groupId}/invite-link`, { method: "POST" }),
  revokeInviteLink: (groupId: string) =>
    request<{ success: boolean }>(`/api/groups/${groupId}/invite-link`, { method: "DELETE" }),
  getJoinLinkPreview: (code: string) =>
    request<JoinLinkPreview>(`/api/groups/join/${code}`),
  joinViaLink: (code: string) =>
    request<{ success: boolean; groupId: string; alreadyMember: boolean }>(`/api/groups/join/${code}`, { method: "POST" }),

  // Cài đặt thanh toán của nhóm: tài khoản nhận chung + hũ Timo (tuỳ chọn)
  getPaymentSettings: (groupId: string) =>
    request<GroupPaymentSettings>(`/api/groups/${groupId}/payment-settings`),
  savePaymentSettings: (
    groupId: string,
    data: {
      bankBin?: string;
      bankAccountNumber?: string;
      bankAccountName?: string;
      /** Chuỗi rỗng = bỏ liên kết hũ. Bỏ hẳn field = giữ nguyên hũ đang có. */
      shareUrl?: string;
      passcode?: string;
    }
  ) =>
    request<GroupPaymentSettings>(`/api/groups/${groupId}/payment-settings`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  checkPotNow: (groupId: string) =>
    request<TimoPotCheckResult>(`/api/groups/${groupId}/payment-settings/check`, { method: "POST" }),

  // Messenger bot
  createBotLinkCode: (groupId: string) =>
    request<{ code: string; expiresAt: string; ttlSeconds: number }>(`/api/groups/${groupId}/bot-link-code`, { method: "POST" }),

  // Nhắc công nợ định kỳ vào group chat — cron của worker gửi, web chỉ bật/tắt và đặt chu kỳ/giờ.
  getDebtReminder: (groupId: string) =>
    request<GroupDebtReminder>(`/api/groups/${groupId}/debt-reminder`),
  saveDebtReminder: (
    groupId: string,
    data: { enabled: boolean; time: string; cycle: DebtReminderCycle; intervalDays: number; weekday: number }
  ) =>
    request<GroupDebtReminder>(`/api/groups/${groupId}/debt-reminder`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Chatbot AI agent (tool-calling) — bật/tắt theo từng nhóm.
  getBotAgent: (groupId: string) =>
    request<GroupBotAgent>(`/api/groups/${groupId}/bot-agent`),
  saveBotAgent: (groupId: string, enabled: boolean) =>
    request<GroupBotAgent>(`/api/groups/${groupId}/bot-agent`, {
      method: "PUT",
      body: JSON.stringify({ enabled }),
    }),

  // Token MCP — kết nối app AI ngoài (Claude Desktop, ChatGPT, Cursor...) vào /mcp.
  listMcpTokens: () => request<McpToken[]>("/api/mcp-tokens"),
  createMcpToken: (label: string) =>
    request<McpTokenCreated>("/api/mcp-tokens", { method: "POST", body: JSON.stringify({ label }) }),
  revokeMcpToken: (id: string) =>
    request<{ ok: boolean }>(`/api/mcp-tokens/${id}`, { method: "DELETE" }),

  // Profiles
  getProfiles: (groupId: string) => request<UserProfile[]>(`/api/profiles?groupId=${encodeURIComponent(groupId)}`),
  getMyProfile: () => request<UserProfile>("/api/profiles/me"),
  getProfile: (id: string) => request<UserProfile>(`/api/profiles/${id}`),
  updateMyProfile: (data: ProfileUpdateInput) =>
    request<UserProfile>("/api/profiles/me", { method: "PUT", body: JSON.stringify(data) }),
  deleteProfile: (id: string) =>
    request<{ success: boolean }>(`/api/profiles/${id}`, { method: "DELETE" }),
};
