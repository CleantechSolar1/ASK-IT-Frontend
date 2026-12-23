import { createRouter, createWebHistory } from "vue-router";
import store from "@/store";
import LoginView from "@/views/Login.vue";
import Dashboard from "@/views/Dashboard.vue";

const routes = [
  {
    path: "/",
    redirect: "/login",
  },
  {
    path: "/login",
    name: "LoginView",
    component: LoginView,
  },

  {
    path: "/auth/microsoft/callback",
    name: "AuthCallbackView",
    component: () => import("@/views/AuthCallback.vue"),
  },
  {
    path: "/teams-login-start",
    name: "TeamsLoginStart",
    component: () => import("@/views/TeamsLoginStart.vue"),
  },
  {
    path: "/raise-ticket",
    component: () => import("@/views/dashboard/RaiseTicket.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/my-tickets",
    component: () => import("@/views/dashboard/MyTickets.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/policy-assistant",
    name: "PolicyAssistant",
    component: () => import("@/views/dashboard/PolicyAssistant.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/approvals",
    name: "ApprovalsList",
    component: () => import("@/views/dashboard/ApprovalsList.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/approval/id/:id",
    name: "ApprovalActionById",
    component: () => import("@/views/ApprovalAction.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/approval/:token",
    name: "ApprovalAction",
    component: () => import("@/views/ApprovalAction.vue"),
    meta: { requiresAuth: true },
  },
  {
    path: "/dashboard",
    name: "Dashboard",
    component: Dashboard,
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/manage-admins",
    name: "ManageAdmins",
    component: () => import("@/views/dashboard/ManageAdmins.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/manage-users",
    name: "ManageUsers",
    component: () => import("@/views/dashboard/ManageUsers.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/email-routing",
    name: "EmailRouting",
    component: () => import("@/views/dashboard/EmailRouting.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
  {
    path: "/admin-activity",
    name: "AdminActivity",
    component: () => import("@/views/dashboard/AdminActivity.vue"),
    meta: { requiresAuth: true, requiresAdmin: true },
  },
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

router.beforeEach(async (to, from, next) => {
  // Wait for the auth status to be checked from the backend
  if (!store.getters["auth/isAuthChecked"]) {
    await store.dispatch("auth/checkAuth");
  }

  const isAuthenticated = store.getters["auth/isAuthenticated"];
  const user = store.getters["auth/currentUser"];
  const isAdmin = user?.role && String(user.role).toLowerCase() === "admin";

  if (to.path === "/login" && isAuthenticated) {
    const redirect = sessionStorage.getItem("postLoginRedirect");
    if (redirect) {
      sessionStorage.removeItem("postLoginRedirect");
      return next(redirect);
    }
    return next(isAdmin ? "/dashboard" : "/my-tickets");
  }

  if (to.matched.some((route) => route.meta.requiresAuth)) {
    if (!isAuthenticated) {
      if (to.fullPath && to.fullPath !== "/login") {
        sessionStorage.setItem("postLoginRedirect", to.fullPath);
      }
      return next("/login");
    }
  }

  if (to.matched.some((route) => route.meta.requiresAdmin)) {
    if (!isAdmin) {
      return next("/my-tickets");
    }
  }

  next();
});

export default router;
