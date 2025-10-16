# AWS Serverless E-Commerce POC

## Architecture Overview
This POC demonstrates a complete serverless e-commerce backend using AWS services:
- **API Gateway**: RESTful API endpoints
- **Lambda Functions**: Business logic execution
- **DynamoDB**: NoSQL database for products, orders, users
- **S3**: Object storage for images and files
- **SNS/SQS**: Event-driven messaging
- **Step Functions**: Order fulfillment workflow
- **Cognito**: User authentication
- **CloudWatch**: Monitoring and logging

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                        Clients                          │
│         (Web App, Mobile App, Third-party APIs)         │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────┐
        │    CloudFront CDN      │ (Global Edge Locations)
        └────────────┬───────────┘
                     │
        ┌────────────▼───────────┐
        │    API Gateway         │ (REST API + WebSocket)
        │    + WAF + Shield      │
        └────────────┬───────────┘
                     │
     ┌───────────────┼───────────────┬──────────────┐
     ▼               ▼               ▼              ▼
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│ Lambda  │    │ Lambda  │    │ Lambda  │    │ Lambda  │
│  User   │    │ Product │    │  Order  │    │ Payment │
│ Service │    │ Service │    │ Service │    │ Service │
└────┬────┘    └────┬────┘    └────┬────┘    └────┬────┘
     │              │              │              │
     └──────────────┴──────┬───────┴──────────────┘
                           │
                    ┌──────▼──────┐
                    │  DynamoDB   │
                    │   Tables    │
                    └─────────────┘
                           │
                    ┌──────▼──────┐
                    │  DynamoDB   │
                    │   Streams   │
                    └──────┬──────┘
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
   ┌─────────┐       ┌─────────┐       ┌─────────┐
   │   SNS   │       │   SQS   │       │  Step   │
   │  Topics │       │  Queues │       │Functions│
   └─────────┘       └─────────┘       └─────────┘
```

## Key Features

### 1. Microservices Architecture
- Independent Lambda functions for each service
- Separate DynamoDB tables per domain
- Event-driven communication via SNS/SQS

### 2. Security Implementation
- API Gateway with API keys and throttling
- Cognito for user authentication
- IAM roles with least privilege
- VPC endpoints for private communication
- Secrets Manager for API keys

### 3. Performance Optimization
- DynamoDB with on-demand scaling
- Lambda reserved concurrency
- API Gateway caching
- CloudFront CDN for static content
- ElastiCache for session management

### 4. Resilience Patterns
- Circuit breaker with AWS Lambda Destinations
- Dead Letter Queues (DLQ) for failed messages
- Retry logic with exponential backoff
- Multi-region deployment capability

## Services Implementation

### User Service
```javascript
// Authentication with Cognito
- POST /auth/signup - User registration
- POST /auth/login - User login
- POST /auth/refresh - Token refresh
- POST /auth/logout - User logout

// User Management
- GET /users/{id} - Get user profile
- PUT /users/{id} - Update user profile
- DELETE /users/{id} - Delete user account
```

### Product Catalog Service
```javascript
// Product Management
- GET /products - List all products
- GET /products/{id} - Get product details
- GET /products/search?q={query} - Search products
- POST /products - Create product (Admin)
- PUT /products/{id} - Update product (Admin)
- DELETE /products/{id} - Delete product (Admin)
```

### Order Service
```javascript
// Order Management
- POST /orders - Create new order
- GET /orders/{id} - Get order details
- GET /orders/user/{userId} - Get user orders
- PUT /orders/{id}/status - Update order status
- POST /orders/{id}/cancel - Cancel order
```

### Inventory Service
```javascript
// Inventory Management
- GET /inventory/{productId} - Check availability
- PUT /inventory/{productId} - Update stock
- POST /inventory/reserve - Reserve items
- POST /inventory/release - Release reservation
```

## Deployment

### Prerequisites
```bash
# Install Serverless Framework
npm install -g serverless

# Install AWS CLI
pip install awscli

# Configure AWS credentials
aws configure
```

### Deploy to AWS
```bash
# Install dependencies
npm install

# Deploy to development
serverless deploy --stage dev

# Deploy to production
serverless deploy --stage prod

# Deploy single function
serverless deploy function -f createOrder --stage dev
```

### Local Development
```bash
# Start offline mode
serverless offline start

# Start DynamoDB local
serverless dynamodb start

# Run tests
npm test
```

## Configuration

### Environment Variables
```yaml
STAGE: dev/staging/prod
REGION: us-east-1
PRODUCTS_TABLE: products-${stage}
ORDERS_TABLE: orders-${stage}
USERS_TABLE: users-${stage}
JWT_SECRET: ${ssm:/jwt-secret}
STRIPE_API_KEY: ${ssm:/stripe-api-key}
```

### DynamoDB Table Design

#### Products Table
```
Primary Key: id (String)
GSI: category-price-index
Attributes:
  - name (String)
  - description (String)
  - category (String)
  - price (Number)
  - inventory (Number)
  - images (List)
```

#### Orders Table
```
Primary Key: id (String)
GSI: userId-createdAt-index
GSI: status-createdAt-index
Attributes:
  - userId (String)
  - items (List)
  - total (Number)
  - status (String)
  - createdAt (Number)
```

## Cost Optimization

### Strategies Implemented
1. **DynamoDB On-Demand**: Pay per request for variable workloads
2. **Lambda Reserved Concurrency**: Predictable performance
3. **S3 Lifecycle Policies**: Archive old data to Glacier
4. **API Gateway Caching**: Reduce Lambda invocations
5. **CloudWatch Log Retention**: 7 days for dev, 30 days for prod

### Estimated Monthly Costs (1M requests/month)
```
API Gateway: $3.50
Lambda: $20.00 (including free tier)
DynamoDB: $25.00 (on-demand)
S3: $5.00
CloudWatch: $10.00
SNS/SQS: $2.00
Total: ~$65.50/month
```

## Monitoring & Observability

### CloudWatch Dashboards
- API Gateway metrics (4XX, 5XX, latency)
- Lambda metrics (invocations, errors, duration)
- DynamoDB metrics (consumed capacity, throttles)
- Custom business metrics

### Alarms Configuration
```yaml
High Error Rate: > 1% errors in 5 minutes
High Latency: > 1000ms p99 latency
DynamoDB Throttling: > 0 user errors
Lambda Concurrent Executions: > 900
```

### X-Ray Tracing
- End-to-end request tracing
- Performance bottleneck identification
- Service map visualization

## Testing

### Unit Tests
```javascript
// Example test for create order
describe('CreateOrder Lambda', () => {
  it('should create order successfully', async () => {
    const event = {
      body: JSON.stringify({
        userId: 'user-123',
        items: [{ productId: 'prod-1', quantity: 2 }]
      })
    };
    
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
  });
});
```

### Integration Tests
```bash
# Run integration tests
npm run test:integration

# Load testing with Artillery
artillery run load-test.yml
```

## CI/CD Pipeline

### GitHub Actions Workflow
```yaml
name: Deploy Serverless
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test
      - name: Deploy to AWS
        run: serverless deploy --stage prod
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
```

## Security Best Practices

1. **Authentication**: JWT tokens with short expiry
2. **Authorization**: Fine-grained IAM policies
3. **Encryption**: Data at rest and in transit
4. **API Security**: Rate limiting, API keys
5. **Input Validation**: Schema validation on all endpoints
6. **Secrets Management**: AWS Secrets Manager
7. **Audit Logging**: CloudTrail for all API calls

## Interview Discussion Points

### Architectural Decisions
- **Why Serverless?**: Cost efficiency, automatic scaling, no server management
- **DynamoDB vs RDS**: NoSQL for flexibility, high performance at scale
- **Event-Driven**: Loose coupling, resilience, scalability
- **Step Functions**: Visual workflows, error handling, retries

### Challenges & Solutions
1. **Cold Starts**: Provisioned concurrency, smaller deployment packages
2. **Vendor Lock-in**: Use abstraction layers, standard protocols
3. **Testing**: Local emulation, comprehensive test pyramid
4. **Debugging**: Structured logging, distributed tracing

### Scalability Considerations
- Auto-scaling Lambda concurrent executions
- DynamoDB auto-scaling or on-demand
- API Gateway throttling for protection
- SQS for load leveling
- Multi-region deployment for global scale

### Future Enhancements
1. GraphQL API with AppSync
2. Real-time features with WebSockets
3. ML recommendations with SageMaker
4. Analytics with Kinesis Data Streams
5. Global distribution with DynamoDB Global Tables