# AWS Architecture Cheatsheet
## Cloud Services & Patterns for Solutions Architects

---

## 🖥️ Compute Services

### EC2 (Elastic Compute Cloud)
```yaml
Instance Types:
  General: t3, m5 (balanced CPU/Memory)
  Compute: c5, c6g (CPU intensive)
  Memory: r5, x1e (RAM intensive)
  Storage: i3, d2 (I/O intensive)
  GPU: p3, g4 (ML/Graphics)

Pricing Models:
  On-Demand: Pay per hour
  Reserved: 1-3 year commitment (up to 72% discount)
  Spot: Bid for unused capacity (up to 90% discount)
  Savings Plans: Flexible pricing model

Key Features:
  - Auto Scaling Groups (ASG)
  - Elastic Load Balancer (ELB)
  - EC2 Instance Store vs EBS
  - Placement Groups (Cluster, Spread, Partition)
```

### Lambda (Serverless)
```python
# Lambda Limits
Memory: 128 MB - 10 GB
Timeout: 15 minutes max
Payload: 6 MB synchronous, 256 KB async
Concurrent Executions: 1000 (soft limit)
Storage: /tmp 512 MB

# Best Practices
- Keep functions small and focused
- Use environment variables for config
- Minimize cold starts (keep warm)
- Use layers for shared dependencies
```

### ECS/EKS/Fargate
```yaml
ECS (Elastic Container Service):
  - AWS native container orchestration
  - Integration with ALB/NLB
  - Task definitions (JSON/YAML)
  
EKS (Elastic Kubernetes Service):
  - Managed Kubernetes
  - Multi-AZ control plane
  - Integration with IAM

Fargate:
  - Serverless containers
  - No EC2 management
  - Pay per vCPU and memory
```

---

## 🗄️ Storage Services

### S3 (Simple Storage Service)
```yaml
Storage Classes:
  Standard: Frequently accessed data
  Standard-IA: Infrequent access (>30 days)
  One Zone-IA: Single AZ storage
  Glacier Instant: Archive, millisecond retrieval
  Glacier Flexible: 1-12 hours retrieval
  Glacier Deep: 12+ hours retrieval
  Intelligent-Tiering: Automatic tier movement

Features:
  - Versioning
  - Lifecycle Policies
  - Cross-Region Replication
  - Transfer Acceleration
  - S3 Select (SQL queries)
  - Event Notifications

Security:
  - Bucket Policies (JSON)
  - ACLs (Legacy)
  - Encryption (SSE-S3, SSE-KMS, SSE-C)
  - MFA Delete
  - Object Lock (WORM)
```

### EBS (Elastic Block Store)
```yaml
Volume Types:
  gp3: General Purpose SSD (3000 IOPS baseline)
  gp2: Previous gen (3 IOPS/GB)
  io1/io2: Provisioned IOPS (up to 64,000)
  st1: Throughput Optimized HDD
  sc1: Cold HDD

Features:
  - Snapshots (incremental, stored in S3)
  - Encryption at rest
  - Multi-Attach (io1/io2 only)
```

### EFS (Elastic File System)
```yaml
Features:
  - NFS for Linux
  - Multi-AZ availability
  - Auto-scaling
  - Lifecycle management

Performance Modes:
  - General Purpose (low latency)
  - Max I/O (higher aggregate throughput)
```

---

## 🗃️ Database Services

### RDS (Relational Database Service)
```yaml
Engines:
  - MySQL, PostgreSQL, MariaDB
  - Oracle, SQL Server
  - Aurora (MySQL/PostgreSQL compatible)

Features:
  - Multi-AZ (synchronous replication)
  - Read Replicas (async, up to 15 for Aurora)
  - Automated Backups (1-35 days)
  - Point-in-time Recovery
  - Database Snapshots

Aurora Advantages:
  - 5x MySQL, 3x PostgreSQL performance
  - Storage auto-scaling (10GB - 128TB)
  - Up to 15 read replicas
  - Serverless option available
  - Global Database (cross-region)
```

### DynamoDB
```yaml
Features:
  - NoSQL, key-value and document
  - Single-digit millisecond latency
  - Auto-scaling
  - Global Tables (multi-region)
  - DynamoDB Streams
  - TTL (Time to Live)

Capacity Modes:
  On-Demand: Pay per request
  Provisioned: 
    - Read/Write Capacity Units (RCU/WCU)
    - Auto-scaling available
    - Reserved capacity (discounts)

Consistency:
  - Eventually Consistent Reads (default)
  - Strongly Consistent Reads (2x RCU)
  - Transactions (ACID)
```

### ElastiCache
```yaml
Redis:
  - Complex data types
  - Pub/Sub
  - Persistence
  - Multi-AZ with Auto-Failover
  - Backup and restore
  - Cluster mode (sharding)

Memcached:
  - Simple caching
  - Multi-threading
  - No persistence
  - No backup
  - Horizontal scaling
```

---

## 🌐 Networking Services

### VPC (Virtual Private Cloud)
```yaml
Components:
  Subnets: Public/Private (per AZ)
  Internet Gateway: VPC internet access
  NAT Gateway/Instance: Private subnet internet access
  Route Tables: Traffic routing rules
  Security Groups: Instance-level firewall (stateful)
  NACLs: Subnet-level firewall (stateless)
  VPC Endpoints: Private connection to AWS services
  VPC Peering: Connect VPCs
  Transit Gateway: Hub for multiple VPCs

CIDR Blocks:
  - VPC: /16 to /28
  - Subnet: Must be subset of VPC CIDR
  - Reserved IPs: First 4 and last 1 in each subnet
```

### CloudFront (CDN)
```yaml
Features:
  - Global edge locations
  - Origin types (S3, ELB, EC2, custom)
  - Behaviors and cache policies
  - Signed URLs/Cookies
  - Origin Access Identity (OAI)
  - Lambda@Edge
  - Real-time metrics

Security:
  - AWS Shield Standard (DDoS)
  - AWS WAF integration
  - Field-level encryption
```

### Route 53 (DNS)
```yaml
Routing Policies:
  Simple: Single resource
  Weighted: Traffic distribution
  Latency: Lowest latency region
  Failover: Active-passive
  Geolocation: Based on location
  Geoproximity: With bias
  Multi-value: Multiple IPs

Features:
  - Health Checks
  - DNS Failover
  - Private Hosted Zones (VPC)
  - Domain Registration
```

---

## 🔐 Security & Identity

### IAM (Identity and Access Management)
```json
// Policy Structure
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow|Deny",
    "Principal": {"AWS": "arn:aws:iam::123456789012:user/username"},
    "Action": ["s3:GetObject", "s3:PutObject"],
    "Resource": "arn:aws:s3:::bucket/*",
    "Condition": {
      "IpAddress": {"aws:SourceIp": "192.168.1.0/24"}
    }
  }]
}

Best Practices:
  - MFA for root and privileged users
  - Principle of least privilege
  - Use roles instead of users
  - Rotate credentials regularly
  - Use AWS Organizations for multi-account
```

### Cognito
```yaml
User Pools:
  - User directory
  - Authentication (sign-up/sign-in)
  - MFA, password policies
  - Social identity providers

Identity Pools:
  - Federated identities
  - Temporary AWS credentials
  - Role-based access control
```

### Secrets Manager vs Parameter Store
```yaml
Secrets Manager:
  - Automatic rotation
  - Cross-region replication
  - Database credentials integration
  - Higher cost

Systems Manager Parameter Store:
  - Simple key-value
  - No automatic rotation
  - Free tier available
  - Integration with other AWS services
```

---

## 🔄 Integration Services

### API Gateway
```yaml
Types:
  REST API: Full features, caching
  HTTP API: Cheaper, faster (no caching)
  WebSocket API: Real-time bidirectional

Features:
  - Request/Response transformation
  - Rate limiting and throttling
  - API keys and usage plans
  - Request validation
  - CORS configuration
  - Custom authorizers (Lambda/Cognito)
```

### SQS (Simple Queue Service)
```yaml
Standard Queue:
  - Unlimited throughput
  - At-least-once delivery
  - Best-effort ordering

FIFO Queue:
  - 300 msg/sec (3000 with batching)
  - Exactly-once processing
  - Order guaranteed

Features:
  - Visibility timeout (0 sec - 12 hours)
  - Message retention (1 min - 14 days)
  - Dead Letter Queue (DLQ)
  - Long polling (up to 20 sec)
```

### SNS (Simple Notification Service)
```yaml
Features:
  - Pub/Sub messaging
  - Push notifications
  - SMS, Email, HTTP/S endpoints
  - Fan-out pattern (SNS + SQS)
  - Message filtering
  - FIFO topics (ordering)
```

### EventBridge (CloudWatch Events)
```yaml
Features:
  - Event bus (default, custom, partner)
  - Rules and targets
  - Schema registry
  - Archive and replay
  - Cross-account/region events
```

---

## 📊 Analytics & Monitoring

### CloudWatch
```yaml
Metrics:
  - Default and custom metrics
  - Namespaces
  - Dimensions
  - Statistics (Average, Sum, Min, Max)
  - Alarms and actions

Logs:
  - Log groups and streams
  - Retention policies
  - Metric filters
  - Insights (query language)
  - Subscription filters

Dashboard:
  - Multi-region metrics
  - Automatic refresh
  - Sharing (public/private)
```

### X-Ray
```yaml
Features:
  - Distributed tracing
  - Service map
  - Performance bottlenecks
  - Error analysis
  - Integration with Lambda, ECS, etc.
```

---

## 🏗️ Infrastructure as Code

### CloudFormation
```yaml
Structure:
  Parameters: Input values
  Resources: AWS resources to create
  Outputs: Values to export
  Mappings: Key-value lookups
  Conditions: Resource creation logic

Features:
  - Stack sets (multi-account/region)
  - Change sets (preview changes)
  - Drift detection
  - Nested stacks
  - Stack policies
```

### CDK (Cloud Development Kit)
```typescript
// TypeScript Example
const bucket = new s3.Bucket(this, 'MyBucket', {
  versioned: true,
  encryption: s3.BucketEncryption.S3_MANAGED,
  lifecycleRules: [{
    id: 'delete-old',
    expiration: Duration.days(30)
  }]
});
```

---

## 💰 Cost Optimization

### Strategies
```yaml
Compute:
  - Right-sizing instances
  - Reserved Instances/Savings Plans
  - Spot Instances for batch jobs
  - Auto-scaling (scale down when idle)

Storage:
  - S3 Lifecycle policies
  - Delete unused EBS snapshots
  - Use appropriate storage classes

Database:
  - Reserved capacity
  - Aurora Serverless for variable loads
  - Delete unused backups

Network:
  - VPC Endpoints (avoid NAT charges)
  - CloudFront for frequent access
  - Direct Connect for high volume

Monitoring:
  - AWS Cost Explorer
  - Budgets and alerts
  - Trusted Advisor
  - Cost allocation tags
```

---

## 🏛️ Architecture Patterns

### Multi-Tier Architecture
```yaml
Presentation Tier:
  - CloudFront + S3 (static content)
  - Route 53 (DNS)

Application Tier:
  - ALB/NLB
  - ECS/EKS or EC2 + Auto Scaling
  - API Gateway + Lambda

Data Tier:
  - RDS Multi-AZ
  - DynamoDB
  - ElastiCache
  - S3 for objects
```

### Serverless Architecture
```yaml
Components:
  - API Gateway → Lambda
  - S3 → Lambda (event triggers)
  - DynamoDB → Lambda (streams)
  - EventBridge → Lambda (scheduled)
  - SQS/SNS → Lambda (async processing)
  - Step Functions (orchestration)
```

### Disaster Recovery
```yaml
Strategies (RPO/RTO):
  Backup & Restore: Hours/Days, Lowest cost
  Pilot Light: Hours, Low cost
  Warm Standby: Minutes, Medium cost
  Multi-Site: Real-time, Highest cost
```

---

## ✅ Well-Architected Framework

### Five Pillars
```yaml
Operational Excellence:
  - Automation
  - Monitoring
  - Documentation

Security:
  - Identity foundation
  - Defense in depth
  - Data protection

Reliability:
  - Test recovery procedures
  - Scale horizontally
  - Stop guessing capacity

Performance Efficiency:
  - Serverless first
  - Global distribution
  - Experiment often

Cost Optimization:
  - Pay for what you use
  - Measure efficiency
  - Analyze spending
```

---

## 🎯 Interview Quick Tips

### Service Limits to Remember
- Lambda: 15 min timeout, 10GB memory
- API Gateway: 29 sec timeout, 10MB payload
- SQS: 256KB message, 14 days retention
- DynamoDB: 400KB item size
- S3: 5TB object, 5GB single PUT

### Common Architecture Questions
1. How to handle 10M requests/day?
2. Design a URL shortener
3. Design a video streaming service
4. Implement auto-scaling strategy
5. Secure multi-tenant architecture

### Cost Comparison
- Lambda vs EC2: Break-even ~65-70% utilization
- RDS vs DynamoDB: RDS cheaper for complex queries
- S3 vs EBS: S3 for object storage, EBS for block
- NAT Gateway vs NAT Instance: Gateway for production