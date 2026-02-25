export interface User {
  uid: string;
  name: string;
  email: string;
  password: string;
  pin: string;
  createdAt: number;
  isVerified: boolean;
}

export interface Message {
  from: string;
  to: string;
  text: string;
  ts: number;
  read: boolean;
  isSystem?: boolean;
}

export interface Chat {
  id: string;
  members: string[];
  createdAt: number;
  lastAt: number;
  isSelfChat?: boolean;
}

export type Screen = 'portal' | 'weather' | 'messaging';
export type MessagingView = 'chats' | 'thread' | 'profile';
