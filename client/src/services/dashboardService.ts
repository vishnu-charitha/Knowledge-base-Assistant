import type { DashboardData } from '../types/dashboard';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export async function fetchDashboardData(token: string): Promise<DashboardData> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/dashboard`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new Error('Unable to connect to the server. Please check your connection.');
  }

  if (!response.ok) {
    let message = `Failed to load dashboard (${response.status})`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) {
        message = data.message;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(message);
  }

  return (await response.json()) as DashboardData;
}
