import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type {
  Category,
  CategoryRow,
  Department,
  DepartmentRow,
  Location,
  LocationRow,
} from "@/types/database";

/**
 * Fetches departments for board filtering (server).
 * Queries: public.departments.
 */
export async function listDepartmentsServer(): Promise<Department[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("departments")
      .select("id, name")
      .order("name", { ascending: true });

    if (error) throw toAppError(error);
    return ((data ?? []) as DepartmentRow[]).map((row) => ({
      id: row.id,
      name: row.name,
    }));
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Fetches categories for the report form chip picker (server).
 * Queries: public.categories.
 */
export async function listCategoriesServer(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add your env vars to .env.local."
    );
  }
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name")
      .order("name", { ascending: true });

    if (error) throw toAppError(error);
    return ((data ?? []) as CategoryRow[]).map((row) => ({
      id: row.id,
      name: row.name,
    }));
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Fetches campus locations for the report form chip picker (server).
 * Queries: public.locations.
 */
export async function listLocationsServer(): Promise<Location[]> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add your env vars to .env.local."
    );
  }
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("locations")
      .select("id, block, floor, room, department_id")
      .order("block", { ascending: true })
      .order("floor", { ascending: true })
      .order("room", { ascending: true });

    if (error) throw toAppError(error);
    return ((data ?? []) as LocationRow[]).map((row) => ({
      id: row.id,
      block: row.block,
      floor: row.floor,
      room: row.room,
      departmentId: row.department_id,
    }));
  } catch (error) {
    throw toAppError(error);
  }
}
