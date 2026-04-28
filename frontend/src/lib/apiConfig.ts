// author: Javier Ignacio Loncon Barria
export const API_BASE_URL: string =
  (import.meta as any)?.env?.VITE_API_BASE_URL ||
  "https://sgc.sycchile.com/api/v1";
