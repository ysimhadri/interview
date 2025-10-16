# System Design Interview Preparation Guide

## 📋 Table of Contents
1. [System Design Framework](#system-design-framework)
2. [Core Concepts](#core-concepts)
3. [Common System Designs](#common-system-designs)
4. [Architecture Patterns](#architecture-patterns)
5. [Interview Approach](#interview-approach)

---

## System Design Framework

### 1. Requirements Gathering (5-10 mins)
```
Functional Requirements:
- What should the system do?
- Core features and use cases
- User interactions

Non-Functional Requirements:
- Scale (users, requests/sec, data volume)
- Performance (latency, throughput)
- Reliability (uptime, SLA)
- Consistency vs Availability trade-offs
```

### 2. Capacity Estimation (5 mins)
```
Traffic Estimates:
- Daily Active Users (DAU): 100M
- Requests per second: DAU * avg_requests_per_user / 86400
- Peak traffic: 2-3x average

Storage Estimates:
- Data per user/request
- Total storage = users * data_per_user
- Growth rate over time

Bandwidth Estimates:
- Read/Write ratio
- Upload: write_qps * avg_request_size
- Download: read_qps * avg_response_size
```

### 3. High-Level Design (10 mins)
```
┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │────▶│   CDN    │────▶│   LB     │
└──────────┘     └──────────┘     └──────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
            ┌──────────┐        ┌──────────┐        ┌──────────┐
            │ App Srv  │        │ App Srv  │        │ App Srv  │
            └──────────┘        └──────────┘        └──────────┘
                    │                   │                   │
                    └───────────────────┼───────────────────┘
                                        ▼
                                ┌──────────┐
                                │  Cache   │
                                └──────────┘
                                        ▼
                                ┌──────────┐
                                │    DB    │
                                └──────────┘
```

### 4. Detailed Design (15-20 mins)
- API design
- Database schema
- Algorithm choices
- Data flow
- Component interactions

### 5. Scale & Optimize (10 mins)
- Bottleneck identification
- Caching strategies
- Database optimization
- Horizontal scaling
- Load balancing

### 6. Trade-offs & Alternatives (5 mins)
- Discuss alternatives
- Justify choices
- Address limitations

---

## Core Concepts

### 🔄 Scalability

#### Vertical Scaling (Scale-Up)
```
Pros:
- Simple implementation
- No code changes
- Good for monoliths

Cons:
- Hardware limits
- Single point of failure
- Expensive at scale
```

#### Horizontal Scaling (Scale-Out)
```
Pros:
- Virtually unlimited scaling
- Cost-effective
- Fault tolerance

Cons:
- Complexity
- Data consistency challenges
- Network overhead
```

### ⚖️ Load Balancing

#### Algorithms
```python
# Round Robin
servers = ['server1', 'server2', 'server3']
current = 0
def get_server():
    global current
    server = servers[current]
    current = (current + 1) % len(servers)
    return server

# Weighted Round Robin
servers = [('server1', 5), ('server2', 3), ('server3', 2)]

# Least Connections
def get_server():
    return min(servers, key=lambda s: s.active_connections)

# Consistent Hashing
import hashlib
def get_server(key):
    hash_value = hashlib.md5(key.encode()).hexdigest()
    return servers[int(hash_value, 16) % len(servers)]
```

#### Types
- **L4 Load Balancing**: Transport layer (IP, Port)
- **L7 Load Balancing**: Application layer (HTTP headers, URL)

### 💾 Caching

#### Cache Levels
```
Browser Cache → CDN → Load Balancer → Application Cache → Database Cache
```

#### Caching Strategies
```python
# Cache-aside (Lazy Loading)
def get_data(key):
    data = cache.get(key)
    if data is None:
        data = database.get(key)
        cache.set(key, data, ttl=3600)
    return data

# Write-through
def save_data(key, value):
    cache.set(key, value)
    database.save(key, value)

# Write-behind (Write-back)
def save_data(key, value):
    cache.set(key, value)
    queue.add_task(lambda: database.save(key, value))
```

#### Cache Eviction Policies
- **LRU** (Least Recently Used)
- **LFU** (Least Frequently Used)
- **FIFO** (First In First Out)
- **TTL** (Time To Live)

### 🗄️ Database

#### SQL vs NoSQL

**SQL (Relational)**
```sql
-- ACID properties
-- Strong consistency
-- Complex queries
-- Fixed schema

CREATE TABLE users (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE
);

-- Joins for relationships
SELECT u.name, o.total
FROM users u
JOIN orders o ON u.id = o.user_id;
```

**NoSQL Types**
```javascript
// Document Store (MongoDB)
{
  "_id": "user123",
  "name": "John",
  "orders": [
    { "id": "order1", "total": 100 },
    { "id": "order2", "total": 200 }
  ]
}

// Key-Value (Redis)
SET user:123:name "John"
GET user:123:name

// Wide-Column (Cassandra)
CREATE TABLE users (
    user_id uuid PRIMARY KEY,
    name text,
    email text
);

// Graph (Neo4j)
CREATE (u:User {name: 'John'})
CREATE (o:Order {id: 'order1'})
CREATE (u)-[:PLACED]->(o)
```

#### Database Scaling

**Replication**
```
Master-Slave:
    Master (Writes)
       ↓
    Slaves (Reads)
    
Master-Master:
    Master ↔ Master
```

**Sharding**
```python
# Range-based sharding
def get_shard(user_id):
    if user_id < 1000000:
        return 'shard1'
    elif user_id < 2000000:
        return 'shard2'
    else:
        return 'shard3'

# Hash-based sharding
def get_shard(user_id):
    return f'shard{hash(user_id) % num_shards}'
```

### 📨 Message Queues

**Pub-Sub Pattern**
```python
# Publisher
message_queue.publish('user-events', {
    'event': 'user_created',
    'user_id': 123
})

# Subscriber
@message_queue.subscribe('user-events')
def handle_user_event(message):
    if message['event'] == 'user_created':
        send_welcome_email(message['user_id'])
```

**Task Queue Pattern**
```python
# Producer
task_queue.enqueue('process_video', video_id=123)

# Consumer
@task_queue.worker
def process_video(video_id):
    video = get_video(video_id)
    transcode(video)
    generate_thumbnails(video)
```

### 🔐 Security

**Authentication & Authorization**
```python
# JWT Token
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "user_id": 123,
    "roles": ["admin"],
    "exp": 1634567890
  },
  "signature": "..."
}

# OAuth 2.0 Flow
1. Client → Authorization Server: Request authorization
2. User → Authorization Server: Grant permission
3. Authorization Server → Client: Authorization code
4. Client → Authorization Server: Exchange code for token
5. Client → Resource Server: Access with token
```

**Rate Limiting**
```python
# Token Bucket Algorithm
class TokenBucket:
    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.tokens = capacity
        self.refill_rate = refill_rate
        self.last_refill = time.time()
    
    def consume(self, tokens=1):
        self.refill()
        if self.tokens >= tokens:
            self.tokens -= tokens
            return True
        return False
    
    def refill(self):
        now = time.time()
        tokens_to_add = (now - self.last_refill) * self.refill_rate
        self.tokens = min(self.capacity, self.tokens + tokens_to_add)
        self.last_refill = now
```

---

## Common System Designs

### 1. URL Shortener (bit.ly)

**Requirements**
- Shorten long URLs
- 100M URLs/day
- < 100ms latency
- Custom aliases
- Analytics

**Design**
```python
# Database Schema
urls_table = {
    'short_url': 'abc123',  # Primary Key
    'long_url': 'https://example.com/very/long/url',
    'created_at': '2024-01-01',
    'expires_at': '2025-01-01',
    'click_count': 0
}

# URL Generation
def generate_short_url(long_url):
    # Option 1: Counter
    counter = get_next_counter()
    short_url = base62_encode(counter)
    
    # Option 2: Hash
    hash_value = md5(long_url + salt)
    short_url = hash_value[:6]
    
    # Check collision and retry if needed
    while exists(short_url):
        short_url = regenerate()
    
    save_url_mapping(short_url, long_url)
    return short_url

# Base62 Encoding
def base62_encode(num):
    chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    result = []
    while num > 0:
        result.append(chars[num % 62])
        num //= 62
    return ''.join(reversed(result))
```

### 2. Social Media Feed (Twitter Timeline)

**Requirements**
- 500M users
- Timeline generation
- Real-time updates
- Follow/Unfollow

**Design**
```python
# Push Model (Write-Heavy)
def post_tweet(user_id, tweet):
    save_tweet(tweet)
    followers = get_followers(user_id)
    for follower in followers:
        add_to_timeline(follower, tweet)  # Pre-computed

# Pull Model (Read-Heavy)
def get_timeline(user_id):
    following = get_following(user_id)
    tweets = []
    for user in following:
        tweets.extend(get_recent_tweets(user))
    return sort_by_time(tweets)

# Hybrid Model
def post_tweet(user_id, tweet):
    save_tweet(tweet)
    # Push to active users
    active_followers = get_active_followers(user_id)
    for follower in active_followers:
        add_to_timeline(follower, tweet)
    # Celebrity users use pull model
```

### 3. Chat System (WhatsApp)

**Requirements**
- 1-1 and group chat
- Online status
- Read receipts
- Media sharing

**Architecture**
```
┌────────┐  WebSocket  ┌──────────────┐
│ Client │◄────────────►│ Chat Server  │
└────────┘              └──────────────┘
                               │
                        ┌──────┼──────┐
                        ▼      ▼      ▼
                    ┌──────┐┌──────┐┌──────┐
                    │Queue ││Cache ││  DB  │
                    └──────┘└──────┘└──────┘

# Message Flow
1. Client A → Server: Send message
2. Server → Queue: Store for reliability
3. Server → DB: Persist message
4. Server → Client B: Push if online
5. Client B → Server: Send read receipt
```

### 4. Video Streaming (YouTube)

**Requirements**
- Video upload/storage
- Multiple resolutions
- Global distribution
- View analytics

**Components**
```python
# Video Processing Pipeline
def process_video(video_file):
    # 1. Upload to raw storage
    raw_video_url = upload_to_s3(video_file)
    
    # 2. Queue processing job
    job_queue.add({
        'video_url': raw_video_url,
        'tasks': ['transcode', 'thumbnail', 'metadata']
    })
    
    # 3. Transcode to multiple formats
    formats = ['144p', '240p', '360p', '480p', '720p', '1080p']
    for format in formats:
        transcode(video_file, format)
    
    # 4. Generate thumbnails
    thumbnails = generate_thumbnails(video_file)
    
    # 5. Upload to CDN
    cdn_urls = upload_to_cdn(transcoded_videos)
    
    # 6. Update metadata
    update_video_metadata(video_id, cdn_urls)

# Adaptive Streaming
def get_video_stream(video_id, user_bandwidth):
    available_formats = get_video_formats(video_id)
    optimal_format = select_format(available_formats, user_bandwidth)
    return get_cdn_url(video_id, optimal_format)
```

### 5. Ride-Sharing (Uber)

**Requirements**
- Match riders with drivers
- Real-time location tracking
- Dynamic pricing
- Payment processing

**Key Algorithms**
```python
# Geospatial Indexing
class QuadTree:
    def __init__(self, boundary, capacity):
        self.boundary = boundary
        self.capacity = capacity
        self.points = []
        self.divided = False
    
    def insert(self, point):
        if not self.boundary.contains(point):
            return False
        
        if len(self.points) < self.capacity:
            self.points.append(point)
            return True
        
        if not self.divided:
            self.subdivide()
        
        # Insert into quadrants
        return (self.northeast.insert(point) or
                self.northwest.insert(point) or
                self.southeast.insert(point) or
                self.southwest.insert(point))

# Driver Matching
def find_nearest_drivers(rider_location, radius=5):
    # Use geohash for proximity search
    geohash = encode_geohash(rider_location)
    nearby_cells = get_nearby_cells(geohash, radius)
    
    drivers = []
    for cell in nearby_cells:
        drivers.extend(get_drivers_in_cell(cell))
    
    # Sort by distance and driver rating
    return sorted(drivers, key=lambda d: (
        distance(rider_location, d.location),
        -d.rating
    ))[:10]

# Dynamic Pricing
def calculate_surge_price(base_price, location, time):
    demand = get_demand(location, time)
    supply = get_available_drivers(location)
    
    surge_multiplier = max(1.0, demand / supply)
    surge_multiplier = min(surge_multiplier, 3.0)  # Cap at 3x
    
    return base_price * surge_multiplier
```

---

## Architecture Patterns

### Microservices Architecture
```
┌──────────────────────────────────────┐
│            API Gateway               │
└──────────┬──────────┬────────────────┘
           │          │
     ┌─────▼──┐  ┌───▼────┐  ┌─────────┐
     │  User  │  │Product │  │  Order  │
     │Service │  │Service │  │ Service │
     └────────┘  └────────┘  └─────────┘
           │          │           │
     ┌─────▼──────────▼───────────▼─────┐
     │     Message Queue (Kafka)        │
     └──────────────────────────────────┘
```

### Event Sourcing
```python
# Events as source of truth
events = [
    {'type': 'AccountCreated', 'id': 123, 'balance': 0},
    {'type': 'MoneyDeposited', 'id': 123, 'amount': 100},
    {'type': 'MoneyWithdrawn', 'id': 123, 'amount': 30},
]

# Rebuild state from events
def get_current_balance(account_id):
    balance = 0
    for event in get_events(account_id):
        if event['type'] == 'AccountCreated':
            balance = event['balance']
        elif event['type'] == 'MoneyDeposited':
            balance += event['amount']
        elif event['type'] == 'MoneyWithdrawn':
            balance -= event['amount']
    return balance
```

### CQRS (Command Query Responsibility Segregation)
```python
# Write Model (Commands)
class WriteDatabase:
    def create_order(self, order_data):
        # Validate and save
        order = validate_order(order_data)
        save_to_write_db(order)
        publish_event('OrderCreated', order)

# Read Model (Queries)
class ReadDatabase:
    def get_order_summary(self, user_id):
        # Optimized for reads
        return query_read_db(f"""
            SELECT COUNT(*) as total_orders,
                   SUM(amount) as total_spent
            FROM order_summary
            WHERE user_id = {user_id}
        """)
```

### Circuit Breaker
```python
class CircuitBreaker:
    def __init__(self, failure_threshold=5, timeout=60):
        self.failure_threshold = failure_threshold
        self.timeout = timeout
        self.failure_count = 0
        self.last_failure_time = None
        self.state = 'CLOSED'  # CLOSED, OPEN, HALF_OPEN
    
    def call(self, func, *args, **kwargs):
        if self.state == 'OPEN':
            if time.time() - self.last_failure_time > self.timeout:
                self.state = 'HALF_OPEN'
            else:
                raise Exception('Circuit breaker is OPEN')
        
        try:
            result = func(*args, **kwargs)
            if self.state == 'HALF_OPEN':
                self.state = 'CLOSED'
                self.failure_count = 0
            return result
        except Exception as e:
            self.failure_count += 1
            self.last_failure_time = time.time()
            
            if self.failure_count >= self.failure_threshold:
                self.state = 'OPEN'
            
            raise e
```

---

## Interview Approach

### ✅ DO's
1. **Ask clarifying questions** - Never assume requirements
2. **Start simple** - Begin with basic design, then iterate
3. **Think out loud** - Explain your reasoning
4. **Consider trade-offs** - No solution is perfect
5. **Draw diagrams** - Visual communication is key
6. **Discuss bottlenecks** - Show you can identify issues
7. **Propose metrics** - How would you monitor the system?

### ❌ DON'Ts
1. **Don't dive into implementation details** too early
2. **Don't ignore non-functional requirements**
3. **Don't over-engineer** - Match solution to scale
4. **Don't forget about failure scenarios**
5. **Don't skip capacity planning**
6. **Don't use technology you can't explain**

### 📝 Example Flow

```
Interviewer: "Design a distributed cache"

You: "I'd like to clarify a few requirements:
1. What's the expected scale? (QPS, data size)
2. What's the consistency requirement?
3. Should it support TTL/eviction?
4. What's the expected latency?
5. Should it be persistent or in-memory only?

Based on the requirements, here's my approach:

[High-Level Design]
- Consistent hashing for distribution
- Replication for fault tolerance
- LRU eviction policy
- Client-side caching layer

[Detailed Components]
- Cache servers: Store key-value pairs
- Proxy layer: Route requests
- Monitoring: Track hit/miss rates

[Scaling Strategy]
- Horizontal scaling with resharding
- Read replicas for hot keys
- Cache warming for cold starts

[Trade-offs]
- Memory vs Disk: Chose memory for speed
- Consistency vs Availability: Eventual consistency
- Complexity vs Performance: Added proxy layer

Any specific area you'd like me to dive deeper into?"
```

---

## 🎯 Key Takeaways

1. **No perfect solution** - Every design has trade-offs
2. **Scale incrementally** - Don't start with Google scale
3. **Know your fundamentals** - CAP theorem, database types, caching
4. **Practice common systems** - URL shortener, chat, feed, etc.
5. **Communicate clearly** - Explain your thought process
6. **Be prepared to adapt** - Requirements may change
7. **Consider operational aspects** - Monitoring, deployment, maintenance

Remember: System design interviews test your ability to think through complex problems, not memorize solutions.