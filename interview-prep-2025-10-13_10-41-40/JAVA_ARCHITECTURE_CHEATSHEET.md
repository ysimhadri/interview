# Java Architecture Cheatsheet
## Essential Patterns & Best Practices for Architects

---

## 🔧 Core Java Concepts

### Collections Framework
```java
// Time Complexities
ArrayList: get O(1), add O(1)*, remove O(n)
LinkedList: get O(n), add O(1), remove O(1)
HashMap: get O(1), put O(1), remove O(1)
TreeMap: get O(log n), put O(log n), remove O(log n)
HashSet: add O(1), remove O(1), contains O(1)
```

### Concurrency Essentials
```java
// Thread-Safe Collections
ConcurrentHashMap > Hashtable (better performance)
CopyOnWriteArrayList (read-heavy scenarios)
BlockingQueue (producer-consumer)

// Synchronization
synchronized, volatile, ReentrantLock
Semaphore, CountDownLatch, CyclicBarrier

// Thread Pools
Executors.newFixedThreadPool(n)
Executors.newCachedThreadPool()
Executors.newScheduledThreadPool(n)
ForkJoinPool (parallel processing)
```

### Java 8+ Features
```java
// Streams
stream().filter().map().collect()
parallelStream() // Use carefully!

// Optional
Optional.ofNullable(value)
        .map(v -> transform(v))
        .orElse(defaultValue)

// CompletableFuture
CompletableFuture.supplyAsync(() -> compute())
                  .thenApply(result -> transform(result))
                  .thenAccept(result -> consume(result))
```

---

## 🏗️ Design Patterns

### Creational Patterns
```java
// Singleton (Thread-Safe)
public enum Singleton {
    INSTANCE;
}

// Builder Pattern
Product.builder()
       .name("Product")
       .price(100)
       .build();

// Factory Pattern
interface ShapeFactory {
    Shape create(String type);
}
```

### Structural Patterns
```java
// Adapter
class Adapter implements Target {
    private Adaptee adaptee;
    public void request() {
        adaptee.specificRequest();
    }
}

// Decorator
abstract class Decorator implements Component {
    protected Component component;
}

// Facade
class Facade {
    private SubSystem1 ss1;
    private SubSystem2 ss2;
    public void operation() {
        ss1.method1();
        ss2.method2();
    }
}
```

### Behavioral Patterns
```java
// Observer
interface Observer {
    void update(State state);
}

// Strategy
interface PaymentStrategy {
    void pay(int amount);
}

// Template Method
abstract class Template {
    final void execute() {
        step1();
        step2();
        hook();
    }
    abstract void step1();
    abstract void step2();
    void hook() {} // Optional
}
```

---

## 🌱 Spring Framework

### Core Annotations
```java
@SpringBootApplication
@RestController / @Controller
@Service / @Component / @Repository
@Autowired / @Inject
@Value("${property.name}")
@ConfigurationProperties(prefix = "app")
@Profile("dev")
@Conditional / @ConditionalOnProperty
```

### REST API Best Practices
```java
@RestController
@RequestMapping("/api/v1/users")
public class UserController {
    
    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public ResponseEntity<User> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.findById(id));
    }
    
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResponseEntity<User> createUser(@Valid @RequestBody UserDto dto) {
        User user = userService.create(dto);
        URI location = ServletUriComponentsBuilder
            .fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(user.getId())
            .toUri();
        return ResponseEntity.created(location).body(user);
    }
    
    @ExceptionHandler(ResourceNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ErrorResponse handleNotFound(ResourceNotFoundException e) {
        return new ErrorResponse(e.getMessage());
    }
}
```

### Spring Boot Configuration
```yaml
# application.yml
spring:
  profiles:
    active: ${SPRING_PROFILE:dev}
  datasource:
    hikari:
      maximum-pool-size: 10
      minimum-idle: 5
      connection-timeout: 30000
  jpa:
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        show_sql: false
        format_sql: true
  cache:
    type: redis
    redis:
      time-to-live: 600000

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
```

---

## 🔌 Microservices Patterns

### Service Communication
```java
// REST Template (deprecated)
RestTemplate restTemplate = new RestTemplate();

// WebClient (Reactive)
WebClient.create("http://service")
         .get()
         .uri("/endpoint")
         .retrieve()
         .bodyToMono(Response.class);

// Feign Client
@FeignClient(name = "user-service")
public interface UserClient {
    @GetMapping("/users/{id}")
    User getUser(@PathVariable Long id);
}
```

### Circuit Breaker (Resilience4j)
```java
@Component
public class ServiceClient {
    @CircuitBreaker(name = "backend", fallbackMethod = "fallback")
    @Retry(name = "backend")
    @Bulkhead(name = "backend")
    @TimeLimiter(name = "backend")
    public String callService() {
        return externalService.call();
    }
    
    public String fallback(Exception e) {
        return "Fallback response";
    }
}
```

### Service Discovery
```java
// Eureka Client
@EnableEurekaClient
@SpringBootApplication

// Consul
@EnableDiscoveryClient
spring.cloud.consul.discovery.enabled=true
```

---

## 📊 Database Patterns

### JPA/Hibernate Optimization
```java
// N+1 Problem Solutions
@EntityGraph(attributePaths = {"orders"})
@Query("SELECT u FROM User u")

// Fetch Join
@Query("SELECT u FROM User u JOIN FETCH u.orders")

// Batch Size
@BatchSize(size = 10)

// Second Level Cache
@Cacheable
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
```

### Transaction Management
```java
@Transactional(
    isolation = Isolation.READ_COMMITTED,
    propagation = Propagation.REQUIRED,
    rollbackFor = Exception.class,
    timeout = 30
)
public void businessMethod() {
    // Transactional code
}
```

### Database Migrations (Flyway)
```sql
-- V1__Create_user_table.sql
CREATE TABLE users (
    id BIGINT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🔒 Security Best Practices

### Spring Security
```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) {
        return http
            .csrf().disable()
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/public/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2.jwt())
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .build();
    }
}
```

### JWT Token Handling
```java
@Component
public class JwtUtil {
    @Value("${jwt.secret}")
    private String secret;
    
    public String generateToken(UserDetails user) {
        return Jwts.builder()
            .setSubject(user.getUsername())
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + 3600000))
            .signWith(SignatureAlgorithm.HS512, secret)
            .compact();
    }
}
```

---

## 📦 Messaging Patterns

### Kafka
```java
// Producer
@Component
public class KafkaProducer {
    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;
    
    public void send(String topic, Object message) {
        kafkaTemplate.send(topic, message)
            .addCallback(
                result -> log.info("Sent: {}", result),
                ex -> log.error("Failed: {}", ex)
            );
    }
}

// Consumer
@KafkaListener(topics = "topic", groupId = "group")
public void consume(ConsumerRecord<String, Object> record) {
    process(record.value());
}
```

### RabbitMQ
```java
@Configuration
public class RabbitConfig {
    @Bean
    public Queue queue() {
        return new Queue("myQueue", true);
    }
    
    @Bean
    public TopicExchange exchange() {
        return new TopicExchange("myExchange");
    }
    
    @Bean
    public Binding binding() {
        return BindingBuilder
            .bind(queue())
            .to(exchange())
            .with("routing.key");
    }
}
```

---

## 🧪 Testing Strategies

### Unit Testing
```java
@ExtendWith(MockitoExtension.class)
class ServiceTest {
    @Mock
    private Repository repository;
    
    @InjectMocks
    private Service service;
    
    @Test
    void testMethod() {
        when(repository.find()).thenReturn(data);
        assertThat(service.process()).isEqualTo(expected);
        verify(repository, times(1)).find();
    }
}
```

### Integration Testing
```java
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(locations = "classpath:application-test.properties")
class IntegrationTest {
    @Autowired
    private MockMvc mockMvc;
    
    @Test
    void testEndpoint() throws Exception {
        mockMvc.perform(get("/api/endpoint"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.field").value("value"));
    }
}
```

---

## 🚀 Performance Optimization

### JVM Tuning
```bash
# Heap Size
-Xms2g -Xmx4g

# GC Settings
-XX:+UseG1GC
-XX:MaxGCPauseMillis=200
-XX:ParallelGCThreads=8

# Monitoring
-XX:+PrintGCDetails
-XX:+PrintGCDateStamps
-Xloggc:gc.log

# Memory Analysis
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/path/to/dump
```

### Caching Strategies
```java
// Spring Cache
@Cacheable(value = "users", key = "#id")
public User findById(Long id) { }

@CacheEvict(value = "users", key = "#id")
public void deleteUser(Long id) { }

@CachePut(value = "users", key = "#user.id")
public User updateUser(User user) { }
```

---

## 📋 Architecture Decision Records (ADR)

### Template
```markdown
# ADR-001: Microservices vs Monolith

## Status
Accepted

## Context
Need to decide architecture for new system

## Decision
Use microservices for better scalability

## Consequences
- Positive: Independent deployment, scaling
- Negative: Increased complexity, network latency
```

---

## 🎯 Interview Quick Reference

### Time Complexities
- Binary Search: O(log n)
- Merge Sort: O(n log n)
- Quick Sort: O(n log n) avg, O(n²) worst
- HashMap operations: O(1) average
- TreeMap operations: O(log n)

### Space Complexities
- Merge Sort: O(n)
- Quick Sort: O(log n)
- DFS: O(h) where h is height
- BFS: O(w) where w is width

### SOLID Principles
- **S**ingle Responsibility
- **O**pen/Closed
- **L**iskov Substitution
- **I**nterface Segregation
- **D**ependency Inversion

### CAP Theorem
- **C**onsistency
- **A**vailability
- **P**artition Tolerance
(Can only guarantee 2 out of 3)

### HTTP Status Codes
- 200: OK
- 201: Created
- 204: No Content
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error
- 503: Service Unavailable