// author: Javier Ignacio Loncon Barria
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getAuthHeaders = (withJson: boolean = false) => {
  const headers: Record<string, string> = {};
  const token = localStorage.getItem("accessToken");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (withJson) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
};
