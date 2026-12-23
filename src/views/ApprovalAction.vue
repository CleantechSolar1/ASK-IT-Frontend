<template>
  <div class="max-w-3xl mx-auto py-8 px-4">
    <div class="mb-6 flex items-center justify-between gap-4">
      <div>
        <p class="text-xs font-bold uppercase tracking-widest text-blue-600">ASK IT</p>
        <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800 mt-1">
          Approval Request
        </h1>
      </div>
      <router-link
        to="/approvals"
        class="text-sm font-semibold text-slate-600 hover:text-blue-600 transition-colors"
      >
        ← All Approvals
      </router-link>
    </div>

    <!-- Loading -->
    <div
      v-if="loading"
      class="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 text-center text-sm text-slate-500"
    >
      Loading approval request...
    </div>

    <!-- Unauthorized -->
    <div
      v-else-if="unauthorized"
      class="bg-white rounded-3xl border border-red-200 shadow-sm p-8 text-center space-y-3"
    >
      <div class="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center text-xl font-bold">
        !
      </div>
      <h2 class="text-lg font-bold text-slate-800">
        You are not authorized to approve this request.
      </h2>
      <p v-if="assignedApproverName" class="text-sm text-slate-600">
        This approval request was assigned to:
        <span class="font-semibold text-slate-800">{{ assignedApproverName }}</span>
      </p>
    </div>

    <!-- Generic Error / Not Found -->
    <div
      v-else-if="loadError"
      class="bg-white rounded-3xl border border-red-200 shadow-sm p-8 text-center space-y-2"
    >
      <h2 class="text-lg font-bold text-slate-800">Unable to Load Approval</h2>
      <p class="text-sm text-red-600">{{ loadError }}</p>
    </div>

    <!-- Approval Details -->
    <div
      v-else-if="approval"
      class="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden"
    >
      <div class="px-6 py-5 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ticket ID</p>
          <p class="text-lg font-bold text-slate-800">{{ ticket.ticketId || approval.ticketCode }}</p>
        </div>
        <span
          class="inline-flex px-3 py-1 text-xs font-bold rounded-full border"
          :class="statusBadgeClass(approval.status)"
        >
          {{ approval.status }}
        </span>
      </div>

      <div class="p-6 space-y-6">
        <!-- Info Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Requested By</p>
            <p class="font-medium text-slate-800 mt-0.5">
              {{ ticket.userId?.name || ticket.userEmail || approval.requestedBy?.name || "—" }}
            </p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Requested Approval From</p>
            <p class="font-medium text-slate-800 mt-0.5">
              {{ approval.approver?.name }} ({{ approval.approver?.email }})
            </p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Category</p>
            <p class="font-medium text-slate-800 mt-0.5">{{ ticket.category || "—" }}</p>
          </div>
          <div v-if="ticket.subCategory">
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sub Category</p>
            <p class="font-medium text-slate-800 mt-0.5">{{ ticket.subCategory }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Department</p>
            <p class="font-medium text-slate-800 mt-0.5">{{ ticket.department || "—" }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Priority</p>
            <p class="font-medium text-slate-800 mt-0.5">{{ ticket.priority || "—" }}</p>
          </div>
        </div>

        <!-- Description -->
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</p>
          <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-700 whitespace-pre-wrap">
            {{ ticket.description || "No description provided." }}
          </div>
        </div>

        <!-- Message from IT -->
        <div v-if="approval.message">
          <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Message from IT ({{ approval.requestedBy?.name }})
          </p>
          <div class="rounded-2xl bg-blue-50/50 border border-blue-100 p-4 text-sm text-slate-700 whitespace-pre-wrap">
            {{ approval.message }}
          </div>
        </div>

        <!-- Expired Banner -->
        <div
          v-if="expired"
          class="rounded-2xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-900 space-y-1"
        >
          <p class="font-bold">This approval request has expired.</p>
          <p>Please contact the IT team to request a new approval.</p>
        </div>

        <!-- Already Approved -->
        <div
          v-else-if="approval.status === 'Approved'"
          class="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2 text-sm text-emerald-900"
        >
          <p class="text-base font-bold">✓ Request Approved</p>
          <p>
            <span class="font-semibold">Approved by:</span>
            {{ approval.approvedBy?.name || approval.approver?.name }}
          </p>
          <p>
            <span class="font-semibold">Date:</span>
            {{ formatDateTime(approval.respondedAt) }}
          </p>
          <p v-if="approval.responseComment">
            <span class="font-semibold">Comment:</span>
            {{ approval.responseComment }}
          </p>
        </div>

        <!-- Already Rejected -->
        <div
          v-else-if="approval.status === 'Rejected'"
          class="rounded-2xl bg-red-50 border border-red-200 p-5 space-y-2 text-sm text-red-900"
        >
          <p class="text-base font-bold">✕ Request Rejected</p>
          <p>
            <span class="font-semibold">Rejected by:</span>
            {{ approval.rejectedBy?.name || approval.approver?.name }}
          </p>
          <p>
            <span class="font-semibold">Date:</span>
            {{ formatDateTime(approval.respondedAt) }}
          </p>
          <p v-if="approval.responseComment">
            <span class="font-semibold">Reason:</span>
            {{ approval.responseComment }}
          </p>
        </div>

        <!-- Pending & Authorized Actions -->
        <div v-else-if="canAct" class="pt-2 border-t border-slate-100 space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Comment / Reason
            </label>
            <textarea
              v-model="comment"
              rows="3"
              placeholder="Add an optional comment (required if rejecting)..."
              :disabled="submitting"
              class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none"
            ></textarea>
          </div>

          <p v-if="actionError" class="text-sm text-red-600 font-medium">
            {{ actionError }}
          </p>

          <div class="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              :disabled="submitting"
              class="px-5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 font-semibold text-sm transition-colors"
              @click="openRejectModal"
            >
              Reject
            </button>
            <button
              type="button"
              :disabled="submitting"
              class="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors shadow-sm"
              @click="showApproveConfirm = true"
            >
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Approve Confirmation Modal -->
    <div
      v-if="showApproveConfirm"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h3 class="text-lg font-bold text-slate-800">Approve Request?</h3>
        <p class="text-sm text-slate-600">
          Are you sure you want to approve this access request?
        </p>
        <div class="flex justify-end gap-3 pt-2">
          <button
            type="button"
            :disabled="submitting"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            @click="showApproveConfirm = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting"
            class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            @click="confirmApprove"
          >
            {{ submitting ? "Approving..." : "Confirm Approval" }}
          </button>
        </div>
      </div>
    </div>

    <!-- Reject Reason Modal -->
    <div
      v-if="showRejectModal"
      class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h3 class="text-lg font-bold text-slate-800">Reject Request</h3>
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Reason for rejection
          </label>
          <textarea
            v-model="rejectReason"
            rows="3"
            placeholder="Please provide a reason for rejecting this request..."
            :disabled="submitting"
            class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-red-500 focus:outline-none focus:ring-4 focus:ring-red-500/10 resize-none"
          ></textarea>
          <p v-if="rejectError" class="mt-1.5 text-xs text-red-600 font-medium">
            {{ rejectError }}
          </p>
        </div>
        <div class="flex justify-end gap-3 pt-2">
          <button
            type="button"
            :disabled="submitting"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            @click="showRejectModal = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="submitting || !rejectReason.trim()"
            class="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white text-sm font-semibold"
            @click="confirmReject"
          >
            {{ submitting ? "Rejecting..." : "Reject Request" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  getApprovalByTokenApi,
  approveByTokenApi,
  rejectByTokenApi,
  getApprovalByIdApi,
  approveByIdApi,
  rejectByIdApi,
} from "@/api/modules/approval";

export default {
  name: "ApprovalAction",

  data() {
    return {
      loading: true,
      loadError: "",
      unauthorized: false,
      assignedApproverName: "",
      approval: null,
      expired: false,
      canAct: false,
      comment: "",
      actionError: "",
      submitting: false,
      showApproveConfirm: false,
      showRejectModal: false,
      rejectReason: "",
      rejectError: "",
    };
  },

  computed: {
    token() {
      return this.$route.params.token || null;
    },
    approvalId() {
      return this.$route.params.id || null;
    },
    ticket() {
      return this.approval?.ticketId || {};
    },
  },

  watch: {
    "$route.fullPath"() {
      this.loadApproval();
    },
  },

  created() {
    this.loadApproval();
  },

  methods: {
    async loadApproval() {
      this.loading = true;
      this.loadError = "";
      this.unauthorized = false;
      this.assignedApproverName = "";
      this.approval = null;

      try {
        const res = this.token
          ? await getApprovalByTokenApi(this.token)
          : await getApprovalByIdApi(this.approvalId);
        const payload = res.data?.data || {};
        this.approval = payload.approval;
        this.expired = Boolean(payload.expired);
        this.canAct = Boolean(payload.canAct);
      } catch (error) {
        const status = error.response?.status;
        const respData = error.response?.data;
        if (status === 403) {
          this.unauthorized = true;
          this.assignedApproverName = respData?.data?.approverName || "";
        } else {
          this.loadError =
            respData?.message || "Could not load approval request.";
        }
      } finally {
        this.loading = false;
      }
    },

    openRejectModal() {
      this.rejectReason = this.comment.trim();
      this.rejectError = "";
      this.showRejectModal = true;
    },

    async confirmApprove() {
      if (this.submitting) return;
      this.submitting = true;
      this.actionError = "";
      try {
        const res = this.token
          ? await approveByTokenApi(this.token, this.comment.trim())
          : await approveByIdApi(this.approvalId, this.comment.trim());
        this.approval = res.data?.data?.approval || this.approval;
        this.canAct = false;
        this.showApproveConfirm = false;
      } catch (error) {
        this.actionError =
          error.response?.data?.message || "Failed to approve request.";
        this.showApproveConfirm = false;
      } finally {
        this.submitting = false;
      }
    },

    async confirmReject() {
      if (this.submitting) return;
      const reason = this.rejectReason.trim();
      if (!reason) {
        this.rejectError = "Reason for rejection is required.";
        return;
      }
      this.submitting = true;
      this.rejectError = "";
      this.actionError = "";
      try {
        const res = this.token
          ? await rejectByTokenApi(this.token, reason)
          : await rejectByIdApi(this.approvalId, reason);
        this.approval = res.data?.data?.approval || this.approval;
        this.canAct = false;
        this.showRejectModal = false;
      } catch (error) {
        this.rejectError =
          error.response?.data?.message || "Failed to reject request.";
      } finally {
        this.submitting = false;
      }
    },

    statusBadgeClass(status) {
      if (status === "Approved")
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      if (status === "Rejected")
        return "bg-red-50 text-red-700 border-red-200";
      return "bg-amber-50 text-amber-700 border-amber-200";
    },

    formatDateTime(date) {
      if (!date) return "—";
      return new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    },
  },
};
</script>
