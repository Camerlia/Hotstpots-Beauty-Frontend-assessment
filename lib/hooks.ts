"use client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCalendar, getService, getSlots, listCategories, listServices, type ServiceFilters } from "./api";

export const useCategories = () =>
  useQuery({ queryKey: ["categories"], queryFn: ({ signal }) => listCategories(signal), staleTime: 5 * 60_000 });
export const useServices = (f: ServiceFilters) =>
  useQuery({ queryKey: ["services", f], queryFn: ({ signal }) => listServices(f, signal), placeholderData: keepPreviousData });
export const useService = (id: string) =>
  useQuery({ queryKey: ["service", id], queryFn: ({ signal }) => getService(id, signal) });
export const useCalendar = (providerId: string, serviceId: string, y: number, m: number) =>
  useQuery({ queryKey: ["calendar", providerId, serviceId, y, m], queryFn: ({ signal }) => getCalendar(providerId, serviceId, y, m, signal), staleTime: 30_000 });
export const useSlots = (providerId: string, serviceId: string, date: string | null) =>
  useQuery({ queryKey: ["slots", providerId, serviceId, date], queryFn: ({ signal }) => getSlots(providerId, serviceId, date as string, signal), enabled: !!date, staleTime: 0 });
