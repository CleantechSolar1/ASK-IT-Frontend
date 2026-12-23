<template>
  <section aria-labelledby="email-routing-title">
    <header class="mb-6">
      <h1 id="email-routing-title" class="text-3xl font-bold tracking-tight text-slate-800">
        Email Routing
      </h1>
      <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Choose the specialist assigned and notified for each new ticket by category and priority,
        or enable Department Wise Assignment for a category to route by department and priority.
        Leave a recipient blank to send the ticket to IT Support only.
      </p>
    </header>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <p v-if="loading" role="status" class="p-6 text-sm text-slate-600">
        Loading email routing…
      </p>
      <div v-else-if="loadError" class="flex flex-wrap items-center gap-3 p-6">
        <p role="alert" class="text-sm text-red-700">{{ loadError }}</p>
        <button type="button" class="text-sm font-semibold text-blue-700 hover:underline" @click="loadRoutes">
          Try again
        </button>
      </div>
      <template v-else>
        <ul class="divide-y divide-slate-200">
          <li v-for="(row, index) in rows" :key="row.key" class="px-4 py-5 sm:px-6">
            <form :aria-labelledby="`routing-category-${index}`" @submit.prevent="saveRoute(row)">
              <!-- Category Header & Department-Wise Toggle -->
              <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 :id="`routing-category-${index}`" class="text-base font-semibold text-slate-800">
                  {{ row.category }}
                </h2>

                <div class="flex items-center gap-4">
                  <div class="flex items-center gap-2.5">
                    <span :id="`dept-toggle-label-${index}`" class="text-sm font-medium text-slate-600">
                      Department Wise Assignment
                    </span>
                    <button
                      type="button"
                      role="switch"
                      :aria-checked="row.departmentWiseAssignment"
                      :aria-labelledby="`dept-toggle-label-${index}`"
                      :disabled="row.saving"
                      :class="[
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
                        row.departmentWiseAssignment ? 'bg-blue-600' : 'bg-slate-200',
                      ]"
                      @click="toggleDepartmentWise(row)"
                    >
                      <span
                        aria-hidden="true"
                        :class="[
                          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                          row.departmentWiseAssignment ? 'translate-x-5' : 'translate-x-0',
                        ]"
                      />
                    </button>
                    <span
                      :class="[
                        'inline-flex min-w-[2.25rem] justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold',
                        row.departmentWiseAssignment
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-100 text-slate-600',
                      ]"
                    >
                      {{ row.departmentWiseAssignment ? "ON" : "OFF" }}
                    </span>
                  </div>

                  <button
                    v-if="row.departmentWiseAssignment"
                    type="submit"
                    :disabled="row.saving || !hasChanges(row)"
                    class="rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {{ row.saving ? "Saving…" : "Save" }}
                  </button>
                </div>
              </div>

              <!-- Mode 1: Department-wise OFF (Category + Priority) -->
              <div v-if="!row.departmentWiseAssignment" class="routing-grid grid items-center gap-3">
                <div class="grid gap-3 sm:grid-cols-3">
                  <label v-for="priority in priorities" :key="priority.key" class="block min-w-0">
                    <span class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {{ priority.label }}
                    </span>
                    <input
                      v-model="row.recipients[priority.key]"
                      type="email"
                      autocomplete="off"
                      spellcheck="false"
                      maxlength="254"
                      placeholder="IT Support only"
                      :disabled="row.saving"
                      class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                      @input="clearFeedback(row)"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  :disabled="row.saving || !hasChanges(row)"
                  class="mt-5 justify-self-start rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 xl:w-full"
                >
                  {{ row.saving ? "Saving…" : "Save" }}
                </button>
              </div>

              <!-- Mode 2: Department-wise ON (Category + Department + Priority) -->
              <div v-else class="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/40">
                <table class="min-w-full divide-y divide-slate-200 text-left">
                  <thead class="bg-slate-50">
                    <tr>
                      <th scope="col" class="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Department
                      </th>
                      <th
                        v-for="priority in priorities"
                        :key="priority.key"
                        scope="col"
                        class="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600"
                      >
                        {{ priority.label }}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 bg-white">
                    <tr v-for="dept in Object.keys(row.departmentRecipients)" :key="dept">
                      <td class="whitespace-nowrap px-4 py-2.5 text-sm font-medium text-slate-700">
                        {{ dept }}
                      </td>
                      <td v-for="priority in priorities" :key="priority.key" class="px-4 py-2">
                        <input
                          v-model="row.departmentRecipients[dept][priority.key]"
                          type="email"
                          autocomplete="off"
                          spellcheck="false"
                          maxlength="254"
                          placeholder="Not configured"
                          :aria-label="`${row.category} - ${dept} - ${priority.label}`"
                          :disabled="row.saving"
                          class="w-full min-w-[11rem] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                          @input="clearFeedback(row)"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div class="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-3">
                  <button
                    type="submit"
                    :disabled="row.saving || !hasChanges(row)"
                    class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {{ row.saving ? "Saving…" : "Save" }}
                  </button>
                </div>
              </div>

              <div aria-live="polite">
                <p v-if="row.error" class="mt-2 text-sm text-red-700">{{ row.error }}</p>
                <p v-else-if="row.saved" class="mt-2 text-sm text-emerald-700">Routing saved.</p>
              </div>
            </form>
          </li>
        </ul>
      </template>
    </div>
  </section>
</template>

<script>
import { getEmailRoutingApi, updateEmailRoutingApi } from "@/api/modules/emailRouting";

const cloneDepartmentRecipients = (deptRecipients = {}) =>
  Object.fromEntries(
    Object.entries(deptRecipients).map(([dept, priorities]) => [
      dept,
      { ...priorities },
    ]),
  );

export default {
  name: "EmailRouting",

  data() {
    return {
      priorities: [
        { key: "low", label: "Low" },
        { key: "medium", label: "Medium" },
        { key: "high", label: "High" },
      ],
      rows: [],
      loading: true,
      loadError: "",
    };
  },

  created() {
    this.loadRoutes();
  },

  methods: {
    async loadRoutes() {
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await getEmailRoutingApi();
        this.rows = data.data.map(
          ({ key, category, departmentWiseAssignment, recipients, departmentRecipients }) => ({
            key,
            category,
            departmentWiseAssignment: Boolean(departmentWiseAssignment),
            originalDepartmentWiseAssignment: Boolean(departmentWiseAssignment),
            recipients: { ...recipients },
            originalRecipients: { ...recipients },
            departmentRecipients: cloneDepartmentRecipients(departmentRecipients),
            originalDepartmentRecipients: cloneDepartmentRecipients(departmentRecipients),
            saving: false,
            saved: false,
            error: "",
          }),
        );
      } catch (error) {
        this.loadError = error.response?.data?.message || "Could not load email routing.";
      } finally {
        this.loading = false;
      }
    },

    toggleDepartmentWise(row) {
      if (row.saving) return;
      row.departmentWiseAssignment = !row.departmentWiseAssignment;
      this.clearFeedback(row);
    },

    changedRecipients(row) {
      const changes = {};
      for (const { key } of this.priorities) {
        const email = row.recipients[key]?.trim() || null;
        if (email !== (row.originalRecipients[key] ?? null)) changes[key] = email;
      }
      return changes;
    },

    changedDepartmentRecipients(row) {
      const changes = {};
      for (const dept of Object.keys(row.departmentRecipients)) {
        const current = row.departmentRecipients[dept] || {};
        const original = row.originalDepartmentRecipients[dept] || {};
        const deptChanges = {};
        for (const { key } of this.priorities) {
          const email = current[key]?.trim() || null;
          if (email !== (original[key] ?? null)) {
            deptChanges[key] = email;
          }
        }
        if (Object.keys(deptChanges).length > 0) {
          changes[dept] = deptChanges;
        }
      }
      return changes;
    },

    hasChanges(row) {
      return (
        row.departmentWiseAssignment !== row.originalDepartmentWiseAssignment ||
        Object.keys(this.changedRecipients(row)).length > 0 ||
        Object.keys(this.changedDepartmentRecipients(row)).length > 0
      );
    },

    clearFeedback(row) {
      row.error = "";
      row.saved = false;
    },

    async saveRoute(row) {
      if (row.saving) return;

      const payload = {};
      if (row.departmentWiseAssignment !== row.originalDepartmentWiseAssignment) {
        payload.departmentWiseAssignment = row.departmentWiseAssignment;
      }

      const recipientChanges = this.changedRecipients(row);
      if (Object.keys(recipientChanges).length > 0) {
        payload.recipients = recipientChanges;
      }

      const deptRecipientChanges = this.changedDepartmentRecipients(row);
      if (Object.keys(deptRecipientChanges).length > 0) {
        payload.departmentRecipients = deptRecipientChanges;
      }

      if (!Object.keys(payload).length) return;

      row.saving = true;
      this.clearFeedback(row);
      try {
        const { data } = await updateEmailRoutingApi(row.key, payload);
        const updated = data.data;
        row.departmentWiseAssignment = Boolean(updated.departmentWiseAssignment);
        row.originalDepartmentWiseAssignment = Boolean(updated.departmentWiseAssignment);
        row.recipients = { ...updated.recipients };
        row.originalRecipients = { ...updated.recipients };
        row.departmentRecipients = cloneDepartmentRecipients(updated.departmentRecipients);
        row.originalDepartmentRecipients = cloneDepartmentRecipients(updated.departmentRecipients);
        row.saved = true;
      } catch (error) {
        row.error = error.response?.data?.message || "Could not save email routing.";
      } finally {
        row.saving = false;
      }
    },
  },
};
</script>

<style scoped>
@media (min-width: 1280px) {
  .routing-grid {
    grid-template-columns: minmax(0, 1fr) 5.5rem;
    column-gap: 0.75rem;
  }
}
</style>
