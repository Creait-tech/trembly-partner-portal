// Shared query options for catalog/event data used across routes.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const packagesQuery = queryOptions({
  queryKey: ["packages"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("packages")
      .select("*")
      .eq("active", true)
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*, category:service_categories(*)")
      .eq("active", true)
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const accommodationCategoriesQuery = queryOptions({
  queryKey: ["accommodation-categories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("accommodation_categories")
      .select("*")
      .eq("active", true)
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const cateringPackagesQuery = queryOptions({
  queryKey: ["catering-packages"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("catering_packages")
      .select("*, meal_rates(*)")
      .eq("active", true)
      .order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const eventsQuery = queryOptions({
  queryKey: ["events"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("retreat_events")
      .select("*, package:packages(*)")
      .order("arrival_date", { ascending: true });
    if (error) throw error;
    return data;
  },
  staleTime: 30 * 1000,
});

export const policiesQuery = queryOptions({
  queryKey: ["policies"],
  queryFn: async () => {
    const { data, error } = await supabase.from("policies").select("*").order("area");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const taskTemplatesQuery = queryOptions({
  queryKey: ["task-templates"],
  queryFn: async () => {
    const { data, error } = await supabase.from("task_templates").select("*").order("sort_key");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60 * 1000,
});
