// Shared admin query options + mutations for the catalog tables.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// ---------- Queries ----------
export const adminServicesQuery = queryOptions({
  queryKey: ["admin", "services"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*, category:service_categories(name)")
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminCategoriesQuery = queryOptions({
  queryKey: ["admin", "categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("service_categories").select("*").order("name");
    if (error) throw error;
    return data;
  },
  staleTime: 60 * 1000,
});

export const adminCateringQuery = queryOptions({
  queryKey: ["admin", "catering"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("catering_packages")
      .select("*, meal_rates(*)")
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminAccommodationQuery = queryOptions({
  queryKey: ["admin", "accommodation"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("accommodation_categories")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminEquipmentQuery = queryOptions({
  queryKey: ["admin", "equipment"],
  queryFn: async () => {
    const { data, error } = await supabase.from("equipment_inventory").select("*").order("name");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminVendorsQuery = queryOptions({
  queryKey: ["admin", "vendors"],
  queryFn: async () => {
    const { data, error } = await supabase.from("vendors").select("*").order("display_name");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminPackagesQuery = queryOptions({
  queryKey: ["admin", "packages"],
  queryFn: async () => {
    const { data, error } = await supabase.from("packages").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminPoliciesQuery = queryOptions({
  queryKey: ["admin", "policies"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("policies")
      .select("*")
      .order("area", { ascending: true });
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminResourcesQuery = queryOptions({
  queryKey: ["admin", "resources"],
  queryFn: async () => {
    const { data, error } = await supabase.from("resources").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminQuestionnairesQuery = queryOptions({
  queryKey: ["admin", "questionnaires"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("questionnaire_templates")
      .select("*")
      .order("name");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const adminTaskTemplatesQuery = queryOptions({
  queryKey: ["admin", "task-templates"],
  queryFn: async () => {
    const { data, error } = await supabase.from("task_templates").select("*").order("sort_key");
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

// ---------- Event oversight (admin/coordinator) ----------
// Full event list with package + memberships, for the control center Events tab.
export const adminEventsQuery = queryOptions({
  queryKey: ["admin", "events"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("retreat_events")
      .select("*, package:packages(*)")
      .order("arrival_date", { ascending: true, nullsFirst: false });
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

// Per-event drill-down: tasks, service selections, financial line items,
// avatar responses, and profitability scenarios — everything the host sees.
export function adminEventDetailQuery(eventId: string) {
  return queryOptions({
    queryKey: ["admin", "event", eventId],
    queryFn: async () => {
      const [tasks, selections, lineItems, scenarios, memberships] = await Promise.all([
        supabase
          .from("event_tasks")
          .select("*")
          .eq("event_id", eventId)
          .order("sort_key", { ascending: false, nullsFirst: false })
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          }),
        supabase
          .from("event_service_selections")
          .select("*, service:services(name, pricing_method, price_display)")
          .eq("event_id", eventId)
          .order("created_at")
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          }),
        supabase
          .from("event_financial_line_items")
          .select("*")
          .eq("event_id", eventId)
          .order("category,created_at")
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          }),
        supabase
          .from("profitability_scenarios")
          .select("*")
          .eq("event_id", eventId)
          .order("created_at")
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          }),
        supabase
          .from("event_memberships")
          .select("*, user_id, role")
          .eq("event_id", eventId)
          .then(({ data, error }) => {
            if (error) throw error;
            return data;
          }),
      ]);
      return { tasks, selections, lineItems, scenarios, memberships };
    },
    staleTime: 30 * 1000,
  });
}

// Per-event avatar response progress (answered / total).
export function adminEventAvatarQuery(eventId: string) {
  return queryOptions({
    queryKey: ["admin", "event", eventId, "avatar"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("avatar_responses")
        .select("status")
        .eq("event_id", eventId);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

// ---------- Helpers ----------
export const PRICING_METHODS = [
  "flat",
  "per_person",
  "per_session",
  "per_hour",
  "per_day",
  "per_night",
  "per_meal",
  "per_vehicle",
  "per_trip",
  "per_item",
  "per_equipment_unit",
  "tiered",
  "min_charge",
  "custom_quote",
];

export const PRICE_DISPLAYS = ["fixed", "starting", "range", "quote_required"];

export const VENDOR_APPROVALS = ["pending", "needs_info", "approved", "declined", "expired"];

export const POLICY_STATUSES = ["draft", "approved"];
