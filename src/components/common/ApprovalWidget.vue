<template>
  <div class="w-full lg:w-80 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Bell :size="16" class="text-blue-600 shrink-0" />
        <span class="text-sm font-bold text-slate-800">Approval Requests</span>
      </div>
      <span
        class="inline-flex items-center justify-center min-w-[1.5rem] h-6 px-2 rounded-full text-xs font-bold"
        :class="approvals.length > 0 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'"
      >
        {{ approvals.length }}
      </span>
    </div>

    <div v-if="loading" class="px-4 py-4 text-xs text-slate-500">
      Loading pending approvals...
    </div>

    <div v-else-if="approvals.length === 0" class="px-4 py-4 text-xs text-slate-500">
      No pending approvals
    </div>

    <ul v-else class="divide-y divide-slate-100 max-h-64 overflow-y-auto">
      <li
        v-for="item in approvals.slice(0, 5)"
        :key="item._id"
        class="px-4 py-3 hover:bg-blue-50/50 transition-colors cursor-pointer"
        @click="$router.push(`/approval/id/${item._id}`)"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-slate-800">
            {{ item.ticketId?.ticketId || item.ticketCode }}
          </span>
          <span
            v-if="item.ticketId?.priority"
            class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
          >
            {{ item.ticketId.priority }}
          </span>
        </div>
        <p class="text-xs font-medium text-slate-700 mt-0.5 truncate">
          {{ item.ticketId?.category }}
          <span v-if="item.ticketId?.subCategory"> → {{ item.ticketId.subCategory }}</span>
        </p>
        <div class="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-500">
          <span class="truncate">Requested by {{ item.requestedBy?.name }}</span>
          <span class="shrink-0">{{ formatDate(item.requestedAt) }}</span>
        </div>
      </li>
    </ul>

    <div class="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 text-right">
      <router-link
        to="/approvals"
        class="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline"
      >
        View All Approvals →
      </router-link>
    </div>
  </div>
</template>

<script>
import { Bell } from "lucide-vue-next";
import { getPendingApprovalsApi } from "@/api/modules/approval";

export default {
  name: "ApprovalWidget",

  components: {
    Bell,
  },

  data() {
    return {
      approvals: [],
      loading: true,
    };
  },

  created() {
    this.loadPending();
  },

  methods: {
    async loadPending() {
      this.loading = true;
      try {
        const res = await getPendingApprovalsApi();
        this.approvals = res.data?.data || [];
      } catch (error) {
        console.error("Failed to load pending approvals widget:", error);
      } finally {
        this.loading = false;
      }
    },

    formatDate(date) {
      if (!date) return "";
      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    },
  },
};
</script>
