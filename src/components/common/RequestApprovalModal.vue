<template>
  <div
    v-if="show"
    class="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div
      class="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
      @click.stop
    >
      <!-- Header -->
      <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
        <div>
          <h3 class="text-lg font-bold text-slate-800">Request Approval</h3>
          <p class="text-xs text-slate-500 mt-0.5">
            Select an approver from the ASK IT user directory.
          </p>
        </div>
        <button
          type="button"
          class="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-full transition-colors"
          @click="$emit('close')"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Body -->
      <form class="p-6 overflow-y-auto space-y-4" @submit.prevent="submitRequest">
        <!-- Ticket Summary -->
        <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-2 text-sm">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ticket ID</span>
            <span class="font-bold text-slate-800">{{ ticket?.ticketId }}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Category</span>
            <span class="font-medium text-slate-700">{{ ticket?.category || "—" }}</span>
          </div>
          <div>
            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Request</span>
            <p class="text-slate-700 text-xs leading-relaxed line-clamp-3">
              {{ ticket?.description || "No description provided." }}
            </p>
          </div>
        </div>

        <!-- Approver Search & Selection -->
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Select Approver
          </label>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name or email..."
            :disabled="loadingUsers || submitting"
            class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            @focus="dropdownOpen = true"
          />

          <div
            v-if="loadingUsers"
            class="mt-2 text-xs text-slate-500"
          >
            Loading users...
          </div>

          <div
            v-else-if="dropdownOpen && filteredUsers.length > 0"
            class="mt-2 max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm"
          >
            <button
              v-for="user in filteredUsers"
              :key="user._id"
              type="button"
              class="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/60 transition-colors flex flex-col"
              :class="selectedApprover?._id === user._id ? 'bg-blue-50' : ''"
              @click="selectApprover(user)"
            >
              <span class="text-sm font-semibold text-slate-800">{{ user.name }}</span>
              <span class="text-xs text-slate-500">{{ user.email }}</span>
            </button>
          </div>

          <p
            v-else-if="dropdownOpen && !loadingUsers && filteredUsers.length === 0"
            class="mt-2 text-xs text-slate-500"
          >
            No matching active users found.
          </p>
        </div>

        <!-- Auto-populated Approver Email -->
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Approver Email
          </label>
          <input
            type="text"
            :value="selectedApprover ? `${selectedApprover.name} (${selectedApprover.email})` : ''"
            readonly
            placeholder="Select an approver above"
            class="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 cursor-not-allowed"
          />
        </div>

        <!-- Optional Message -->
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Message / Reason (Optional)
          </label>
          <textarea
            v-model="message"
            rows="3"
            placeholder="Add context or reason for the approver..."
            :disabled="submitting"
            class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none"
          ></textarea>
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600 font-medium">
          {{ errorMessage }}
        </p>

        <!-- Footer -->
        <div class="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            :disabled="submitting"
            class="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
            @click="$emit('close')"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="submitting || !selectedApprover"
            class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shadow-sm"
          >
            {{ submitting ? "Sending..." : "Send Approval Request" }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import { getUsersApi } from "@/api/modules/user";
import { createTicketApprovalApi } from "@/api/modules/approval";

export default {
  name: "RequestApprovalModal",

  props: {
    show: Boolean,
    ticket: Object,
  },

  emits: ["close", "sent"],

  data() {
    return {
      users: [],
      loadingUsers: false,
      searchQuery: "",
      dropdownOpen: true,
      selectedApprover: null,
      message: "",
      submitting: false,
      errorMessage: "",
    };
  },

  computed: {
    filteredUsers() {
      const q = this.searchQuery.trim().toLowerCase();
      const activeUsers = this.users.filter((u) => u.isActive !== false);
      if (!q) return activeUsers.slice(0, 25);
      return activeUsers
        .filter(
          (u) =>
            (u.name && u.name.toLowerCase().includes(q)) ||
            (u.email && u.email.toLowerCase().includes(q)),
        )
        .slice(0, 25);
    },
  },

  watch: {
    show(val) {
      if (val) {
        this.resetForm();
        if (this.users.length === 0) {
          this.loadUsers();
        }
      }
    },
  },

  methods: {
    resetForm() {
      this.searchQuery = "";
      this.dropdownOpen = true;
      this.selectedApprover = null;
      this.message = "";
      this.errorMessage = "";
    },

    async loadUsers() {
      this.loadingUsers = true;
      try {
        const res = await getUsersApi();
        this.users = res.data?.data || [];
      } catch (error) {
        this.errorMessage =
          error.response?.data?.message || "Could not load users.";
      } finally {
        this.loadingUsers = false;
      }
    },

    selectApprover(user) {
      this.selectedApprover = user;
      this.searchQuery = user.name;
      this.dropdownOpen = false;
      this.errorMessage = "";
    },

    async submitRequest() {
      if (!this.selectedApprover || !this.ticket?._id || this.submitting) return;
      this.submitting = true;
      this.errorMessage = "";
      try {
        const res = await createTicketApprovalApi(this.ticket._id, {
          approverId: this.selectedApprover._id,
          message: this.message.trim(),
        });
        this.$emit("sent", res.data?.data);
      } catch (error) {
        this.errorMessage =
          error.response?.data?.message || "Failed to send approval request.";
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>
