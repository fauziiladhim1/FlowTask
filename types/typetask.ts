// types/typetask.ts
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: Date;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface TaskLocation {
  latitude: number;
  longitude: number;
  address: string;
  name?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO string format
  dueTime?: string; // Format: "HH:mm"
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'in-progress' | 'completed';
  categoryId: string;
  category?: Category;
  location?: TaskLocation;
  createdAt: string;
  updatedAt: string;
  userId: string;
  notes?: string;
}

export interface TaskFilter {
  category?: string;
  status?: Task['status'];
  priority?: Task['priority'];
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface NotificationSettings {
  taskReminders: boolean;
  dueDateAlerts: boolean;
  emailNotifications: boolean;
}

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  notifications: NotificationSettings;
  language: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  overdue: number;
}