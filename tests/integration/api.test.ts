import request from 'supertest';
import app from '../../src/app';

describe('API Integration Tests', () => {
  let authToken: string;

  beforeAll(async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'demo@example.com',
        password: 'Demo@123',
      });
    
    authToken = response.body.data.token;
  });

  describe('Health Check', () => {
    it('should return 200 OK', async () => {
      const response = await request(app).get('/api/v1/health');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('OK');
    });
  });

  describe('Transactions', () => {
    it('should get user transactions', async () => {
      const response = await request(app)
        .get('/api/v1/transactions')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
    });

    it('should create a new transaction', async () => {
      const response = await request(app)
        .post('/api/v1/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 100.50,
          currency: 'USD',
          type: 'debit',
          description: 'Test transaction',
          source: 'bank',
        });
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Aggregation', () => {
    it('should get aggregation data', async () => {
      const response = await request(app)
        .get('/api/v1/aggregation')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalAmount).toBeDefined();
    });

    it('should get summary data', async () => {
      const response = await request(app)
        .get('/api/v1/aggregation/summary')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});