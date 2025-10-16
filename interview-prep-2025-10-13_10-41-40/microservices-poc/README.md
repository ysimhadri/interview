# Microservices POC - E-Commerce System

## Architecture Overview
This POC demonstrates a complete microservices architecture for an e-commerce system with:
- API Gateway (Spring Cloud Gateway)
- Service Discovery (Eureka)
- User Service
- Product Service
- Order Service
- Circuit Breaker Pattern (Resilience4j)
- Distributed Tracing (Sleuth + Zipkin)
- Centralized Configuration (Spring Cloud Config)
- Message Queue (RabbitMQ/Kafka)

## Services Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│   API Gateway       │ (Port: 8080)
│   (Spring Cloud     │
│    Gateway)         │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ Service Discovery   │ (Port: 8761)
│    (Eureka)         │
└─────────────────────┘
       │
       ├────────────┬────────────┬─────────────┐
       ▼            ▼            ▼             ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│  User    │ │ Product  │ │  Order   │ │ Config   │
│ Service  │ │ Service  │ │ Service  │ │ Server   │
│ (8081)   │ │ (8082)   │ │ (8083)   │ │ (8888)   │
└──────────┘ └──────────┘ └──────────┘ └──────────┘
       │            │            │
       └────────────┼────────────┘
                    ▼
            ┌──────────────┐
            │   Database   │
            │  (H2/MySQL)  │
            └──────────────┘
```

## Key Patterns Demonstrated

1. **Service Discovery**: Automatic service registration and discovery
2. **API Gateway**: Single entry point with routing and filtering
3. **Circuit Breaker**: Fault tolerance with fallback mechanisms
4. **Distributed Tracing**: Request tracking across services
5. **Event-Driven**: Async communication between services
6. **CQRS**: Command Query Responsibility Segregation in Order Service
7. **Saga Pattern**: Distributed transactions for order processing
8. **Database per Service**: Each service has its own database

## Prerequisites
- Java 17+
- Maven 3.6+
- Docker & Docker Compose
- Postman (for testing)

## Quick Start

1. Start infrastructure services:
```bash
docker-compose up -d
```

2. Start services in order:
```bash
# 1. Config Server
cd config-server && mvn spring-boot:run

# 2. Eureka Server
cd eureka-server && mvn spring-boot:run

# 3. API Gateway
cd api-gateway && mvn spring-boot:run

# 4. Microservices
cd user-service && mvn spring-boot:run
cd product-service && mvn spring-boot:run
cd order-service && mvn spring-boot:run
```

3. Access services:
- Eureka Dashboard: http://localhost:8761
- API Gateway: http://localhost:8080
- Zipkin: http://localhost:9411

## API Endpoints

### User Service (via Gateway)
- GET `/api/users/{id}` - Get user by ID
- POST `/api/users` - Create user
- PUT `/api/users/{id}` - Update user

### Product Service (via Gateway)
- GET `/api/products` - List products
- GET `/api/products/{id}` - Get product
- POST `/api/products` - Create product
- PUT `/api/products/{id}/inventory` - Update inventory

### Order Service (via Gateway)
- POST `/api/orders` - Create order
- GET `/api/orders/{id}` - Get order
- GET `/api/orders/user/{userId}` - Get user orders
- PUT `/api/orders/{id}/status` - Update order status

## Testing Scenarios

### 1. Circuit Breaker Test
```bash
# Stop product service
# Try to create an order
# Should get fallback response
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{"userId": 1, "productId": 1, "quantity": 2}'
```

### 2. Load Balancing Test
```bash
# Start multiple instances of product service
# Make multiple requests
# Check logs for round-robin distribution
```

### 3. Distributed Transaction (Saga)
```bash
# Create order that triggers:
# 1. Check product availability
# 2. Reserve inventory
# 3. Process payment
# 4. Create order
# If any step fails, compensate previous steps
```

## Monitoring

- **Eureka Dashboard**: Service registration status
- **Zipkin**: Distributed trace visualization
- **Actuator Endpoints**: Health, metrics, info
- **Spring Boot Admin**: Comprehensive monitoring

## Configuration

Environment-specific configs are in config-server:
- `application.yml` - Common configuration
- `application-dev.yml` - Development
- `application-prod.yml` - Production

## Security Implementation

- JWT-based authentication
- OAuth2 with Spring Security
- Service-to-service authentication
- Rate limiting at API Gateway

## Performance Optimizations

- Connection pooling
- Caching with Redis
- Async processing
- Database indexing
- Response compression

## Production Considerations

1. **Containerization**: Dockerfiles for each service
2. **Orchestration**: Kubernetes deployment files
3. **CI/CD**: Jenkins/GitHub Actions pipeline
4. **Monitoring**: Prometheus + Grafana
5. **Logging**: ELK Stack integration
6. **Service Mesh**: Istio configuration

## Interview Discussion Points

1. **Why microservices over monolithic?**
   - Independent deployment
   - Technology diversity
   - Fault isolation
   - Horizontal scaling

2. **Challenges faced:**
   - Data consistency
   - Network latency
   - Debugging complexity
   - Testing strategies

3. **How to handle transactions?**
   - Saga pattern implementation
   - Event sourcing
   - Two-phase commit alternatives

4. **Service communication:**
   - REST vs gRPC vs GraphQL
   - Synchronous vs Asynchronous
   - Message queues vs HTTP

5. **Deployment strategy:**
   - Blue-Green deployment
   - Canary releases
   - Rolling updates
   - Feature flags