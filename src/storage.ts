import { User, Chat, Message } from './types';

const USERS_KEY = 'sw_users';
const SESSION_KEY = 'sw_session';
const CHATS_KEY = 'sw_chats';
const MSGS_KEY = 'sw_msgs';

export const storage = {
  getUsers: (): Record<string, User> => {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
    } catch {
      return {};
    }
  },
  saveUsers: (users: Record<string, User>) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },
  getChats: (): Record<string, Chat> => {
    try {
      return JSON.parse(localStorage.getItem(CHATS_KEY) || '{}');
    } catch {
      return {};
    }
  },
  saveChats: (chats: Record<string, Chat>) => {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
  },
  getMsgs: (): Record<string, Message[]> => {
    try {
      return JSON.parse(localStorage.getItem(MSGS_KEY) || '{}');
    } catch {
      return {};
    }
  },
  saveMsgs: (msgs: Record<string, Message[]>) => {
    localStorage.setItem(MSGS_KEY, JSON.stringify(msgs));
  },
  getSession: (): { uid: string; exp: number } | null => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch {
      return null;
    }
  },
  setSession: (uid: string) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ uid, exp: Date.now() + 86400000 }));
  },
  clearSession: () => {
    localStorage.removeItem(SESSION_KEY);
  },
  clearAll: () => {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CHATS_KEY);
    localStorage.removeItem(MSGS_KEY);
  },
  initSelfChat: (uid: string) => {
    const chats = storage.getChats();
    const msgs = storage.getMsgs();
    
    // Check if self-chat already exists
    const selfChatId = Object.keys(chats).find(id => chats[id].isSelfChat && chats[id].members.includes(uid));
    if (selfChatId) return selfChatId;

    // Create new self-chat
    const newId = `self_${uid}_${Date.now()}`;
    chats[newId] = {
      id: newId,
      members: [uid],
      createdAt: Date.now(),
      lastAt: Date.now(),
      isSelfChat: true
    };

    // Add welcome message
    msgs[newId] = [{
      from: uid,
      to: uid,
      text: "👋 Welcome to your private space.\n\nSave notes, draft messages, or store anything you want to keep handy.\n\nOnly you can see this.",
      ts: Date.now(),
      read: false,
      isSystem: true
    }];

    storage.saveChats(chats);
    storage.saveMsgs(msgs);
    return newId;
  }
};
