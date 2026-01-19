import axios from 'axios';

const API_BASE = '/api';

export interface BotSession {
  session_id: string;
  status: 'generating' | 'awaiting_token' | 'deploying' | 'running' | 'stopped' | 'error';
  prompt: string;
  generated_code?: string;
  container_id?: string;
  error?: string;
}

export interface GenerateResponse {
  session_id: string;
  status: string;
  prompt: string;
  generated_code: string;
}

export interface DeployResponse {
  session_id: string;
  status: string;
}

export const api = {
  async generateBot(prompt: string, botName?: string): Promise<GenerateResponse> {
    const response = await axios.post(`${API_BASE}/generate`, {
      prompt,
      bot_name: botName,
    });
    return response.data;
  },

  async deployBot(sessionId: string, telegramToken: string): Promise<DeployResponse> {
    const response = await axios.post(`${API_BASE}/deploy`, {
      session_id: sessionId,
      telegram_token: telegramToken,
    });
    return response.data;
  },

  async getSession(sessionId: string): Promise<BotSession> {
    const response = await axios.get(`${API_BASE}/session/${sessionId}`);
    return response.data;
  },

  async stopBot(sessionId: string): Promise<void> {
    await axios.post(`${API_BASE}/stop/${sessionId}`);
  },

  async getBotLogs(sessionId: string): Promise<string> {
    const response = await axios.get(`${API_BASE}/logs/${sessionId}`);
    return response.data.logs;
  },

  async listBots(): Promise<BotSession[]> {
    const response = await axios.get(`${API_BASE}/bots`);
    return response.data.bots;
  },
};
