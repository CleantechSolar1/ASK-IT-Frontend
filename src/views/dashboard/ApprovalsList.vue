<template>
  <div class="max-w-6xl mx-auto py-8 px-4 space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-800">
          Approval Requests
        </h1>
        <p class="text-slate-500 mt-1">
          Review and manage ticket approval requests.
        </p>
      </div>

      <div v-if="isAdmin" class="flex items-center gap-2">
        <button
          type="button"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border"
          :class="scope === 'mine' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'"
          @click="setScope('mine')"
        >
          Assigned to Me
        </button>
        <button
          type="button"
          class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border"
          :class="scope === 'all' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'"
          @click="setScope('all')"
        >
          All Organization
        </button>
      </div>
    </div>

    <!-- Status Filter Tabs -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="tab in statusTabs"
        :key="tab"
        type="button"
        class="px-4 py-2 rounded-xl text-sm font-semibold border transition-colors"
        :class="statusFilter === tab ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'"
        @click="setStatusFilter(tab)"
      >
        {{ tab }}
      </button>
    </div>

    <!-- Table Card -->
    <div class="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
      <div v-if="loading" class="p-10 text-center text-sm text-slate-500">
        Loading approvals...
      </div>

      <div v-else-if="approvals.length === 0" class="p-12 text-center text-sm text-slate-500">
        No approval requests found for this filter.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-100 text-left">
          <thead class="bg-slate-50/70 text-xs font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-6 py-4">Ticket ID</th>
              <th class="px-6 py-4">Category</th>
              <th class="px-6 py-4">Requested By</th>
              <th class="px-6 py-4">Approver</th>
              <th class="px-6 py-4">Priority</th>
              <th class="px-6 py-4">Status</th>
              <th class="px-6 py-4">Requested</th>
              <th class="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-sm">
            <tr
              v-for="item in approvals"
              :key="item._id"
              class="hover:bg-slate-50/70 transition-colors cursor-pointer"
              @click="openApproval(item)"
            >
              <td class="px-6 py-4 font-bold text-slate-800 whitespace-nowrap">
                {{ item.ticketId?.ticketId || item.ticketCode }}
              </td>
              <td class="px-6 py-4 text-slate-700">
                <div class="font-medium">{{ item.ticketId?.category || "—" }}</div>
                <div v-if="item.ticketId?.subCategory" class="text-xs text-slate-500">
                  {{ item.ticketId.subCategory }}
                </div>
              </td>
              <td class="px-6 py-4 text-slate-600">
                {{ item.requestedBy?.name || "—" }}
              </td>
              <td class="px-6 py-4 text-slate-600">
                {{ item.approver?.name || "—" }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="font-medium text-slate-700">{{ item.ticketId?.priority || "—" }}</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span
                  class="inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full border"
                  :class="statusClass(item.status)"
                >
                  {{ item.status }}
                </span>
              </td>
              <td class="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                {{ formatDate(item.requestedAt) }}
              </td>
              <td class="px-6 py-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  class="text-xs font-bold text-blue-600 hover:underline"
                  @click.stop="openApproval(item)"
                >
                  View
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters } from "vuex";
import { getApprovalsApi } from "@/api/modules/approval";

export default {
  name: "ApprovalsList",

  data() {
    return {
      statusTabs: ["Pending", "Approved", "Rejected", "All"],
      statusFilter: "Pending",
      scope: "mine",
      approvals: [],
      loading: true,
    };
  },

  computed: {
    ...mapGetters("auth", ["currentUser"]),
    isAdmin() {
      return String(this.currentUser?.role || "").toLowerCase() === "admin";
    },
  },

  created() {
    this.loadApprovals();
  },

  methods: {
    setStatusFilter(tab) {
      this.statusFilter = tab;
      this.loadApprovals();
    },
    setScope(scope) {
      this.scope = scope;
      this.loadApprovals();
    },
    async loadApprovals() {
      this.loading = true;
      try {
        const params = { scope: this.scope };
        if (this.statusFilter !== "All") {
          params.status = this.statusFilter;
        }
        const res = await getApprovalsApi(params);
        this.approvals = res.data?.data || [];
      } catch (error) {
        console.error("Failed to load approvals:", error);
      } finally {
        this.loading = false;
      }
    },
    openApproval(item) {
      this.$router.push(`/approval/id/${item._id}`);
    },
    statusClass(status) {
      if (status === "Approved")
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      if (status === "Rejected")
        return "bg-red-50 text-red-700 border-red-200";
      return "bg-amber-50 text-amber-700 border-amber-200";
    },
    formatDate(date) {
      if (!date) return "—";
      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    },
  },
};
</script>
