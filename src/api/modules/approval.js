import api from "../axios";

export const createTicketApprovalApi = (ticketId, payload) =>
  api.post(`/tickets/${ticketId}/approvals`, payload);

export const getTicketApprovalsApi = (ticketId) =>
  api.get(`/tickets/${ticketId}/approvals`);

export const getPendingApprovalsApi = () =>
  api.get("/approvals/pending");

export const getApprovalsApi = (params = {}) =>
  api.get("/approvals", { params });

export const getApprovalByTokenApi = (token) =>
  api.get(`/approvals/token/${encodeURIComponent(token)}`);

export const approveByTokenApi = (token, comment = "") =>
  api.post(`/approvals/token/${encodeURIComponent(token)}/approve`, { comment });

export const rejectByTokenApi = (token, comment) =>
  api.post(`/approvals/token/${encodeURIComponent(token)}/reject`, { comment });

export const getApprovalByIdApi = (id) =>
  api.get(`/approvals/${id}`);

export const approveByIdApi = (id, comment = "") =>
  api.post(`/approvals/${id}/approve`, { comment });

export const rejectByIdApi = (id, comment) =>
  api.post(`/approvals/${id}/reject`, { comment });
