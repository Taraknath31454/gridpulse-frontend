export const apiConfig = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
} as const;

// Replace the mock service bundle with API-backed adapters here after the API Gateway is available.
export const isApiGatewayConfigured = apiConfig.baseUrl.length > 0;
