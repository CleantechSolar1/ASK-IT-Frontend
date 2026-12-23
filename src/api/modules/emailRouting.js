import api from "../axios";

export const getEmailRoutingApi = () => api.get("/email-routing");

export const updateEmailRoutingApi = (category, payload) =>
  api.patch("/email-routing", { category, ...payload });
