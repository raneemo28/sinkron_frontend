import api from './client';

export interface BadgeDefinition {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  criteria?: string | null;
}

export const badgesApi = {
  list: () => api.get<BadgeDefinition[]>('/badges'),
};