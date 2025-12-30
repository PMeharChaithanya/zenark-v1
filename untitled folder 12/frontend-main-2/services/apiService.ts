import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://srv1116243.hstgr.cloud';
const AUTH_URL = 'https://service.zenark.in/zenark';
// Use direct cloud URL for all features to avoid proxy issues
const CHAT_BASE_URL = BASE_URL;

export interface AuthResponse {
  token: string;
  id: string;
  email: string;
  name?: string;
  roles?: string[];
  passwordChanged?: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface QuestionOption {
  label: {
    en: string;
    hi: string;
  };
  value: number;
}

export interface OptionSet {
  _id: string;
  name: string;
  description: string;
  options: QuestionOption[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BackendQuestion {
  _id: string;
  text: {
    en: string;
  };
  type: 'single_choice' | 'multiple_choice' | 'text';
  optionSetId?: OptionSet;
  isRequired: boolean;
  isActive: boolean;
  version: number;
  tool: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendQuestionnaire {
  _id: string;
  title: {
    en: string;
    hi: string;
  };
  description: {
    en: string;
    hi: string;
  };
  tool: string;
  week: number;
  questions: BackendQuestion[];
  isActive: boolean;
}

export interface QuestionnaireResponse {
  questionnaire: BackendQuestionnaire;
  week: number;
}

// Frontend interfaces (transformed from backend)
export interface QuestionOptionValue {
  label: string;
  value: number;
}

export interface Question {
  id: string;
  question: string;
  type: 'text' | 'options' | 'scale';
  options?: string[];
  optionValues?: QuestionOptionValue[];
  placeholder?: string;
  subtext?: string;
}

export interface Questionnaire {
  id: string;
  title: string;
  description?: string;
  questions: Question[];
  week?: number;
  isInitial?: boolean;
}

export interface ApiError {
  message: string;
  status: number;
}

// Report types (loosely typed to be resilient to backend changes)
export interface QuestionnaireReport {
  questionnaireId: string;
  createdAt?: string;
  updatedAt?: string;
  // Optional common fields; unknown fields are kept via index signature
  title?: string;
  summary?: string;
  score?: number | Record<string, any>;
  insights?: Array<{ title?: string; detail?: string } | string>;
  [key: string]: any;
}

class ApiService {
  private baseURL: string;
  private chatBaseURL: string;
  private authBaseURL: string;

  constructor() {
    this.baseURL = BASE_URL;
    this.chatBaseURL = CHAT_BASE_URL;
    this.authBaseURL = AUTH_URL;
  }

  // Helper method to get stored token
  private async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  // Helper method to store token
  private async storeToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem('authToken', token);
    } catch (error) {
      console.error('Error storing token:', error);
    }
  }

  // Helper method to remove token
  private async removeToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem('authToken');
    } catch (error) {
      console.error('Error removing token:', error);
    }
  }

  // Helper method to make authenticated requests
  private async makeRequest(
    endpoint: string,
    options: RequestInit = {},
    target: 'default' | 'chat' | 'auth' = 'default'
  ): Promise<any> {
    const token = await this.getToken();
    // const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAifQ.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"; // Hardcoded for debugging

    let baseUrl;
    switch (target) {
      case 'auth':
        baseUrl = this.authBaseURL;
        break;
      case 'chat':
        baseUrl = this.chatBaseURL;
        break;
      default:
        baseUrl = this.baseURL;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add existing headers from options
    if (options.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(options.headers)) {
        options.headers.forEach(([key, value]) => {
          headers[key] = value;
        });
      } else {
        Object.assign(headers, options.headers);
      }
    }

    // Add authorization header if token exists
    if (token) {
      // Fix: Remove 'x-auth-token' as it causes CORS errors (backend doesn't allow it in Access-Control-Allow-Headers)
      // Only use standard Bearer token
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      console.log('🔵 Making request to:', `${baseUrl}${endpoint}`);
      console.log('🔵 Request headers:', { ...headers });
      console.log('🔵 Request body:', config.body);

      // Add timeout: 30 seconds for all requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log('🔵 Response status:', response.status);
      console.log('🔵 Response ok:', response.ok);

      if (!response.ok) {
        let errorData: any = null;
        const contentType = response.headers.get('content-type');

        try {
          if (contentType && contentType.includes('application/json')) {
            errorData = await response.json();
          } else {
            errorData = { text: await response.text() };
          }
        } catch (parseError) {
          errorData = { message: 'Could not parse error response', raw: response.statusText };
        }

        console.error('🔴 Error response data:', JSON.stringify(errorData, null, 2));
        console.error('🔴 Full error details:', {
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          errorData: errorData
        });

        // Handle 401 Unauthorized - token expired
        if (response.status === 401) {
          console.error('🔴 Unauthorized (401) - Token expired or invalid');
          await this.removeToken();
        }

        throw {
          message: errorData?.message || errorData?.error || `HTTP ${response.status}`,
          status: response.status,
          errorData: errorData,
        } as ApiError;
      }

      const responseData = await response.json();
      console.log('🟢 Success response data:', JSON.stringify(responseData, null, 2));
      return responseData;
    } catch (error: any) {
      // Handle timeout
      if (error.name === 'AbortError') {
        console.error('🔴 Request timeout after 60 seconds');
        throw {
          message: 'Request timeout - please check your connection',
          status: 0,
        } as ApiError;
      }

      if (error instanceof Error) {
        throw {
          message: error.message,
          status: 0,
        } as ApiError;
      }
      throw error;
    }
  }

  // Authentication methods
  async signup(name: string, email: string, password: string): Promise<AuthResponse> {
    console.log('ApiService.signup called with:', { name, email, password: '***' });

    // API expects 'username' field. Since users login with email, we'll use email as username
    const requestBody = {
      username: email,
      email,
      password,
      roles: ['user']
    };

    const response = await this.makeRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    }, 'auth');

    if (response.token) {
      await this.storeToken(response.token);
    }

    return response;
  }

  async signin(email: string, password: string): Promise<AuthResponse> {
    console.log('ApiService.signin called with:', { email, password: '***' });

    const requestBody = { username: email, email, password };

    const response = await this.makeRequest('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    }, 'auth');

    if (response.token) {
      await this.storeToken(response.token);
    }

    return response;
  }

  async signout(): Promise<void> {
    try {
      await this.makeRequest('/api/auth/signout', {
        method: 'POST',
      }, 'auth');
    } finally {
      await this.removeToken();
    }
  }

  async changePassword(newPassword: string): Promise<void> {
    return await this.makeRequest('/api/auth/changepassword', {
      method: 'POST',
      body: JSON.stringify({ newpassword: newPassword }),
    }, 'auth');
  }

  async changeName(name: string): Promise<any> {
    console.log('🔵 [changeName] Starting name change:', { name });

    try {
      const token = await this.getToken();
      console.log('🔵 [changeName] Token retrieved:', token ? `${token.substring(0, 20)}...` : 'null');

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (token) {
        // Fix: Remove 'x-auth-token' to avoid CORS errors
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Explicitly use AUTH_URL here as this function doesn't use makeRequest
      const url = `${this.authBaseURL}/api/auth/changename`;
      console.log('🔵 [changeName] Making request to:', url);
      console.log('🔵 [changeName] Headers:', { ...headers, Authorization: headers.Authorization ? 'Bearer ***' : 'none' });

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name }),
      });

      console.log('🔵 [changeName] Response status:', response.status);
      console.log('🔵 [changeName] Response ok:', response.ok);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to parse error' }));
        console.error('🔴 [changeName] Error response:', errorData);
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      const responseData = await response.json();
      console.log('🟢 [changeName] Success response:', responseData);
      return responseData;
    } catch (error: any) {
      console.error('🔴 [changeName] Exception caught:', error.message);
      throw error;
    }
  }

  // Check if user is authenticated
  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return !!token;
  }

  // Helper method to transform backend data to frontend format
  private transformQuestionnaire(response: QuestionnaireResponse): Questionnaire {
    const { questionnaire } = response;

    const transformedQuestions: Question[] = questionnaire.questions.map((q: BackendQuestion) => {
      let questionType: 'text' | 'options' | 'scale' = 'text';
      let options: string[] | undefined;
      let optionValues: QuestionOptionValue[] | undefined;

      if (q.type === 'single_choice' || q.type === 'multiple_choice') {
        questionType = 'options';
        if (q.optionSetId && q.optionSetId.options) {
          options = q.optionSetId.options.map(option => option.label.en);
          optionValues = q.optionSetId.options.map(option => ({
            label: option.label.en,
            value: option.value
          }));
        }
      }

      return {
        id: q._id,
        question: q.text.en,
        type: questionType,
        options,
        optionValues,
        placeholder: questionType === 'text' ? 'Enter your answer...' : undefined,
      };
    });

    return {
      id: questionnaire._id,
      title: questionnaire.title.en,
      description: questionnaire.description.en,
      questions: transformedQuestions,
      week: response.week,
      isInitial: questionnaire.tool === 'initial_assessment',
    };
  }

  // Questionnaire methods
  async getNextQuestionnaire(): Promise<Questionnaire> {
    const response: QuestionnaireResponse = await this.makeRequest('/api/questionnaire/getNextQuestionnaireForUser', {
      method: 'GET',
    });

    return this.transformQuestionnaire(response);
  }


  async markQuestionnaireCompleted(questionnaireId: string): Promise<void> {
    return await this.makeRequest('/api/questionnaire/markQuestionnaireCompleted', {
      method: 'POST',
      body: JSON.stringify({ questionnaireId }),
    });
  }

  // Report methods
  async getReportForQuestionnaire(id: string): Promise<QuestionnaireReport> {
    const response = await this.makeRequest(`/api/report/getReportForQuestionnaire/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
    return response as QuestionnaireReport;
  }

  // Response methods
  async submitOrUpdateAnswer(
    questionId: string,
    answer: string,
    questionnaireId?: string
  ): Promise<void> {
    return await this.makeRequest('/api/response/submitOrUpdateAnswer', {
      method: 'POST',
      body: JSON.stringify({
        questionId,
        answer,
        questionnaireId
      }),
    });
  }

  // Fetch meditation audios by genre name
  async getMeditationAudiosByGenre(genreName: string): Promise<any> {
    return await this.makeRequest(`/api/meditation/audios/genre/name/${encodeURIComponent(genreName)}`, {
      method: 'GET',
    });
  }

  // Public method to get all meditation genres
  async getGenres(): Promise<any> {
    return await this.makeRequest('/api/meditation/genres', { method: 'GET' });
  }

  // Chat methods (using new server)
  async chat(message: string, name?: string, questionIndex?: number, token?: string, sessionId?: string): Promise<any> {
    // Get token from storage if not provided
    const authToken = token || await AsyncStorage.getItem('authToken');

    // Build payload with EXACT field names backend expects
    const payload = {
      text: message,  // Backend expects "text" for this endpoint
      name: name || 'User',  // Backend expects "name"
      question_index: questionIndex?.toString() || '0',  // Backend expects "question_index" as string
      token: authToken || '',  // Backend expects "token"
      session_id: sessionId || ''  // Backend expects "session_id"
    };

    console.log('🔵 Chat API Request:', {
      endpoint: '/chat',
      baseURL: this.chatBaseURL,
      payload: payload,
      fullUrl: `${this.chatBaseURL}/chat`,
      method: 'POST'
    });

    try {
      const response = await this.makeRequest('/chat', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, 'chat');

      console.log('🟢 Chat API Response Success:', response);
      return response;
    } catch (error: any) {
      console.error('🔴 Chat API Error:', {
        message: error?.message,
        status: error?.status,
        errorData: error?.errorData,
        fullError: error
      });
      throw error;
    }
  }

  async studyBuddyChat(message: string, name?: string, exam?: string, subjects?: string, token?: string, sessionId?: string): Promise<any> {
    const authToken = token || await AsyncStorage.getItem('authToken');

    const payload = {
      question: message, // Updated to 'question' per verified fix
      name: name || 'User',
      exam: exam || '',
      subjects: subjects || '',
      token: authToken || '',
      session_id: sessionId || ''
    };

    console.log('🔵 Study Buddy API Request:', {
      endpoint: '/exam_buddy',
      baseURL: this.chatBaseURL,
      payload: payload,
      fullUrl: `${this.chatBaseURL}/exam_buddy`,
      method: 'POST'
    });

    return await this.makeRequest('/exam_buddy', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 'chat');
  }

  async saveChat(chatData: any): Promise<any> {
    // Ensure token is present
    const authToken = await AsyncStorage.getItem('authToken');
    const payload = {
      ...chatData,
      token: authToken || ''
    };

    return await this.makeRequest('/save_chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 'chat');
  }

  async generateReport(reportData: any): Promise<any> {
    // Get token from storage
    const authToken = await AsyncStorage.getItem('authToken');

    // Add token to payload - Verified: Token only is sufficient, but session_id doesn't hurt if backend ignores it
    // However, our verified flow used ONLY token. 
    // But wait, the app needs to generate report for a SPECIFIC session. 
    // The verified flow in debug_500.py used token only, but that was after save_chat with session_id.
    // The backend likely infers session from context or generates for the user's *latest* session if session_id is missing?
    // Actually, looking at app.py from testing: report_payload = {"token": TEST_TOKEN}
    // So let's stick to that for now, but if we need specific session, we might need to pass it.
    // The backend developer said "Token only per latest backend update".

    const payload = {
      token: authToken || ''
    };

    return await this.makeRequest('/generate_report', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, 'chat');
  }
}

export const apiService = new ApiService();
export default apiService;
