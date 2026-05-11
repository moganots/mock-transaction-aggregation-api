import { AuthService } from '../../src/services/auth.service';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Test@123',
        firstName: 'Test',
        lastName: 'User',
      };

      const result = await authService.register(userData);
      
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(userData.email);
      expect(result.token).toBeDefined();
      expect(result.user).not.toHaveProperty('password');
    });

    it('should throw error if user already exists', async () => {
      const userData = {
        email: 'demo@example.com',
        password: 'Demo@123',
        firstName: 'Demo',
        lastName: 'User',
      };

      await expect(authService.register(userData)).rejects.toThrow('User already exists');
    });
  });

  describe('login', () => {
    it('should login with valid credentials', async () => {
      const result = await authService.login('demo@example.com', 'Demo@123');
      
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe('demo@example.com');
      expect(result.token).toBeDefined();
    });

    it('should throw error with invalid credentials', async () => {
      await expect(
        authService.login('demo@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid credentials');
    });
  });
});