import apiClient from "./client";
import { API_ROUTES } from "@/constants/api";
import type { Credential, BillingData } from "@/types";

export async function fetchCredentials(): Promise<Credential[]> {
  const { data } = await apiClient.get(API_ROUTES.credentials);
  return data.credentials;
}

export async function createCredential(payload: {
  name: string;
  value: string;
}): Promise<Credential> {
  const { data } = await apiClient.post(API_ROUTES.credentials, payload);
  return data.credential;
}

export async function deleteCredential(id: string): Promise<void> {
  await apiClient.delete(API_ROUTES.credentials, { params: { id } });
}

export async function fetchBilling(): Promise<BillingData> {
  const { data } = await apiClient.get(API_ROUTES.billing);
  return data;
}
